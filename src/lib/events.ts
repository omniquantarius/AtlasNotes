// Tauri event listener setup for layout notifications
import { listen } from '@tauri-apps/api/event';
import { showToast } from './toast';

export async function setupEventListeners() {
  try {
    // Listen for layout save confirmation
    await listen('layout_saved', (event) => {
      console.log('Layout saved to:', event.payload);
    });

    // Listen for layout reset confirmation  
    await listen('layout_reset', () => {
      console.log('Layout reset completed');
    });
  } catch (e) {
    // Events only available in desktop mode
    console.log('Event listeners not available in web mode');
  }
}