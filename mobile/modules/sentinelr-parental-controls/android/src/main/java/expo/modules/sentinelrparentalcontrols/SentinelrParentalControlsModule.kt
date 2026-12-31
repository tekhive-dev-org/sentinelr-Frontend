package expo.modules.sentinelrparentalcontrols

import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale

class SentinelrParentalControlsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SentinelrParentalControls")

    Function("isAccessibilityServiceEnabled") {
      SentinelrEnforcementStore.isAccessibilityServiceEnabled(requireContext())
    }

    Function("openAccessibilitySettings") {
      SentinelrEnforcementStore.openAccessibilitySettings(requireContext())
    }

    AsyncFunction("getInstalledApps") {
      getInstalledApps()
    }

    Function("isInstalledAppsInventoryDirty") {
      InstalledAppsInventoryStore.isDirty(requireContext())
    }

    Function("consumeInstalledAppsInventoryDirty") {
      InstalledAppsInventoryStore.consumeDirty(requireContext())
    }

    Function("clearInstalledAppsInventoryDirty") {
      InstalledAppsInventoryStore.clearDirty(requireContext())
      true
    }

    Function("applyControls") { payload: Map<String, Any?> ->
      SentinelrEnforcementStore.savePayload(requireContext(), payload)
      SentinelrAccessibilityService.requestPolicyReevaluation()
      true
    }

    Function("clearControls") {
      SentinelrEnforcementStore.clear(requireContext())
      true
    }

    Function("getEnforcementState") {
      SentinelrEnforcementStore.getStateMap(requireContext())
    }
  }

  private fun getInstalledApps(): List<Map<String, Any>> {
    val context = requireContext()
    val packageManager = context.packageManager
    val launcherIntent = Intent(Intent.ACTION_MAIN).apply {
      addCategory(Intent.CATEGORY_LAUNCHER)
    }
    val resolvedApps = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      packageManager.queryIntentActivities(
        launcherIntent,
        PackageManager.ResolveInfoFlags.of(0L),
      )
    } else {
      @Suppress("DEPRECATION")
      packageManager.queryIntentActivities(launcherIntent, 0)
    }

    return resolvedApps
      .mapNotNull { resolveInfo ->
        val applicationInfo = resolveInfo.activityInfo?.applicationInfo ?: return@mapNotNull null
        val packageName = applicationInfo.packageName?.trim().orEmpty()
        if (packageName.isBlank() || packageName == context.packageName) {
          return@mapNotNull null
        }

        val appName = runCatching {
          applicationInfo.loadLabel(packageManager).toString().trim()
        }.getOrNull().orEmpty().ifBlank { packageName }
        val systemFlags = ApplicationInfo.FLAG_SYSTEM or ApplicationInfo.FLAG_UPDATED_SYSTEM_APP

        packageName to mapOf(
          "packageName" to packageName,
          "appName" to appName,
          "category" to mapCategory(applicationInfo, packageName, appName),
          "isSystemApp" to ((applicationInfo.flags and systemFlags) != 0),
        )
      }
      .toMap()
      .toSortedMap()
      .values
      .toList()
  }

  private fun mapCategory(
    applicationInfo: ApplicationInfo,
    packageName: String,
    appName: String,
  ): String {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      return when (applicationInfo.category) {
        ApplicationInfo.CATEGORY_GAME -> "Gaming"
        ApplicationInfo.CATEGORY_SOCIAL -> "Social Media"
        ApplicationInfo.CATEGORY_AUDIO,
        ApplicationInfo.CATEGORY_VIDEO,
        ApplicationInfo.CATEGORY_IMAGE,
        ApplicationInfo.CATEGORY_NEWS -> "Entertainment"
        ApplicationInfo.CATEGORY_PRODUCTIVITY -> "Productivity"
        ApplicationInfo.CATEGORY_UNDEFINED -> inferFallbackCategory(packageName, appName)
        else -> "Other"
      }
    }
    return inferFallbackCategory(packageName, appName)
  }

  private fun inferFallbackCategory(packageName: String, appName: String): String {
    val normalizedPackage = packageName.lowercase(Locale.ROOT)
    val normalizedName = appName.lowercase(Locale.ROOT)
    val searchableName = "$normalizedPackage $normalizedName"
    val knownSocialPackages = listOf(
      "com.facebook.katana",
      "com.facebook.orca",
      "com.instagram.android",
      "com.twitter.android",
      "com.zhiliaoapp.musically",
      "com.snapchat.android",
      "com.linkedin.android",
      "com.reddit.frontpage",
      "org.telegram.messenger",
      "com.whatsapp",
      "com.discord",
      "com.pinterest",
      "com.tumblr",
    )
    val socialNameTerms = listOf(
      "facebook",
      "instagram",
      "messenger",
      "snapchat",
      "tiktok",
      "twitter",
      "whatsapp",
      "telegram",
      "reddit",
      "discord",
      "pinterest",
      "threads",
      "linkedin",
      "tumblr",
    )
    if (
      knownSocialPackages.any(normalizedPackage::startsWith) ||
      socialNameTerms.any(normalizedName::contains)
    ) {
      return "Social Media"
    }

    val educationTerms = listOf(
      "education",
      "school",
      "student",
      "learn",
      "study",
      "classroom",
      "academy",
    )
    return if (educationTerms.any(searchableName::contains)) "Education" else "Other"
  }

  private fun requireContext() =
    appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("React context is not available")
}
