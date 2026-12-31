package expo.modules.sentinelrparentalcontrols

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast
import java.net.IDN
import java.net.URI

class SentinelrAccessibilityService : AccessibilityService() {
  private var lastBlockedTarget: String? = null
  private var lastBlockedAt = 0L

  override fun onServiceConnected() {
    super.onServiceConnected()
    activeService = this
    enforceCurrentWindow()
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null || event.eventType !in supportedEventTypes) return

    val packageName = event.packageName?.toString()?.trim().orEmpty()
    if (packageName.isBlank()) return

    val appReason = SentinelrEnforcementStore.getActiveReason(applicationContext, packageName)
    if (appReason != null) {
      blockTarget(packageName, appReason)
      return
    }

    if (packageName in supportedBrowserPackages) {
      enforceBlockedDomain(packageName)
    }
  }

  override fun onInterrupt() {
    // No-op.
  }

  override fun onDestroy() {
    if (activeService === this) activeService = null
    super.onDestroy()
  }

  private fun enforceCurrentWindow() {
    val root = rootInActiveWindow ?: return
    val packageName = root.packageName?.toString()?.trim().orEmpty()
    if (packageName.isBlank()) return

    val appReason = SentinelrEnforcementStore.getActiveReason(applicationContext, packageName)
    if (appReason != null) {
      blockTarget(packageName, appReason)
    } else if (packageName in supportedBrowserPackages) {
      enforceBlockedDomain(packageName, root)
    }
  }

  private fun enforceBlockedDomain(
    packageName: String,
    activeRoot: AccessibilityNodeInfo? = rootInActiveWindow,
  ) {
    val root = activeRoot ?: return
    val hostname = findBrowserHostname(root, packageName) ?: return
    if (SentinelrEnforcementStore.isDomainBlocked(applicationContext, hostname)) {
      blockTarget(hostname, "This website is blocked")
    }
  }

  private fun findBrowserHostname(root: AccessibilityNodeInfo, packageName: String): String? {
    browserAddressViewIds[packageName].orEmpty().forEach { viewId ->
      root.findAccessibilityNodeInfosByViewId(viewId).orEmpty().forEach { node ->
        extractHostname(node.text?.toString())?.let { return it }
        extractHostname(node.contentDescription?.toString())?.let { return it }
      }
    }

    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    var inspected = 0
    while (queue.isNotEmpty() && inspected < 160) {
      val node = queue.removeFirst()
      inspected += 1
      val isEditableAddressCandidate =
        node.isEditable || node.className?.toString()?.endsWith("EditText") == true
      if (isEditableAddressCandidate) {
        extractHostname(node.text?.toString())?.let { return it }
      }
      for (index in 0 until node.childCount) {
        node.getChild(index)?.let(queue::addLast)
      }
    }
    return null
  }

  private fun extractHostname(rawValue: String?): String? {
    val value = rawValue?.trim().orEmpty()
    if (value.isBlank() || value.any { it.isWhitespace() }) return null

    return runCatching {
      val uri = URI(if (SCHEME_PATTERN.containsMatchIn(value)) value else "https://$value")
      val host = uri.host ?: return@runCatching null
      IDN.toASCII(host).lowercase().trimEnd('.').takeIf { it.contains('.') }
    }.getOrNull()
  }

  private fun blockTarget(target: String, reason: String) {
    val returnedHome = performGlobalAction(GLOBAL_ACTION_HOME)
    maybeNotifyBlocked(target, if (returnedHome) reason else "$reason. Return to Home.")
  }

  private fun maybeNotifyBlocked(target: String, reason: String) {
    val now = System.currentTimeMillis()
    val shouldNotify = target != lastBlockedTarget || now - lastBlockedAt > 1500
    if (!shouldNotify) return

    lastBlockedTarget = target
    lastBlockedAt = now
    Toast.makeText(applicationContext, reason, Toast.LENGTH_SHORT).show()
  }

  companion object {
    private val SCHEME_PATTERN = Regex("^[a-zA-Z][a-zA-Z0-9+.-]*://")
    private val supportedEventTypes = setOf(
      AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED,
      AccessibilityEvent.TYPE_WINDOWS_CHANGED,
      AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED,
      AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED,
    )
    private val supportedBrowserPackages = setOf(
      "com.android.chrome",
      "com.brave.browser",
      "com.microsoft.emmx",
      "com.sec.android.app.sbrowser",
      "org.mozilla.firefox",
      "com.opera.browser",
    )
    private val browserAddressViewIds = mapOf(
      "com.android.chrome" to listOf("com.android.chrome:id/url_bar"),
      "com.brave.browser" to listOf("com.brave.browser:id/url_bar"),
      "com.microsoft.emmx" to listOf("com.microsoft.emmx:id/url_bar"),
      "com.sec.android.app.sbrowser" to listOf(
        "com.sec.android.app.sbrowser:id/location_bar_edit_text",
        "com.sec.android.app.sbrowser:id/url_bar",
      ),
      "org.mozilla.firefox" to listOf(
        "org.mozilla.firefox:id/mozac_browser_toolbar_url_view",
        "org.mozilla.firefox:id/url_bar",
      ),
      "com.opera.browser" to listOf("com.opera.browser:id/url_field"),
    )

    @Volatile
    private var activeService: SentinelrAccessibilityService? = null

    fun requestPolicyReevaluation() {
      Handler(Looper.getMainLooper()).post {
        activeService?.enforceCurrentWindow()
      }
    }
  }
}
