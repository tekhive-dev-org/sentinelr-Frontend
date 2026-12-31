package expo.modules.sentinelrparentalcontrols

import android.content.Context

object InstalledAppsInventoryStore {
  private const val PREFERENCES_NAME = "sentinelr_installed_apps_inventory"
  private const val DIRTY_KEY = "is_dirty"

  private fun preferences(context: Context) =
    context.getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE)

  fun markDirty(context: Context) {
    preferences(context).edit().putBoolean(DIRTY_KEY, true).apply()
  }

  fun isDirty(context: Context): Boolean =
    preferences(context).getBoolean(DIRTY_KEY, false)

  fun consumeDirty(context: Context): Boolean {
    val isDirty = isDirty(context)
    if (isDirty) clearDirty(context)
    return isDirty
  }

  fun clearDirty(context: Context) {
    preferences(context).edit().remove(DIRTY_KEY).apply()
  }
}
