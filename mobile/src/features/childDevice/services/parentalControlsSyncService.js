import { apiService } from '../../../services/api';
import { storageService } from '../../../services/storageService';
import {
  applyNativeControls,
  clearNativeControls,
} from '../../../services/androidParentalEnforcement';

export async function syncNativeParentalControlsFromApi() {
  const isPaired = await storageService.isPaired();
  if (!isPaired) {
    await clearNativeControls();
    return { controls: null, activities: [], isUnpaired: true };
  }

  try {
    const status = await apiService.getMyParentalControls();
    const controls = status?.controls || null;

    if (controls) {
      await applyNativeControls(controls);
    } else {
      await clearNativeControls();
    }

    return {
      ...status,
      controls,
    };
  } catch (error) {
    if (
      error?.code === 'PARENTAL_CONTROLS_NOT_FOUND' ||
      error?.status === 404
    ) {
      await clearNativeControls();
      return { controls: null, activities: [], isNotFound: true };
    }

    throw error;
  }
}
