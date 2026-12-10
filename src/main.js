import './legacy/timber-menu-guard.js';
// Redesign preview layer: evaluated first (as in the demo), does nothing unless previewed. See src/novy/README.md.
import './novy/index.js';
import auditPreview from './modules/audit-preview/index.js';
import socialIcons from './modules/social-icons/index.js';
import { start } from './core/index.js';
import carouselSwipe from './modules/carousel-swipe/index.js';
import gallerySwipe from './modules/gallery-swipe/index.js';
import listView from './modules/list-view/index.js';
import qtyPicker, { prepareQuantities } from './modules/qty-picker/index.js';
import cartCount from './modules/cart-count/index.js';
import cartModalSpeed from './modules/cart-modal-speed/index.js';
import categoryBestsellersSidebar from './modules/category-bestsellers-sidebar/index.js';
import homepageCategories from './modules/homepage-categories/index.js';
import menuCardClick from './modules/menu-card-click/index.js';
import sidebarActivePath from './modules/sidebar-active-path/index.js';
import productTextCleanup from './modules/product-text-cleanup/index.js';
import categoryFilterCompact from './modules/category-filter-compact/index.js';
import footerMenu from './modules/footer-menu/index.js';
import footerContacts from './modules/footer-contacts/index.js';
import partnersSlider from './modules/partners-slider/index.js';
import instagram from './modules/instagram/index.js';
import footerPayments from './modules/footer-payments/index.js';
import emptyCart from './modules/empty-cart/index.js';
import mobileCategoryControls from './modules/mobile-category-controls/index.js';
import informationMessage from './modules/information-message/index.js';
import headerServiceBar from './modules/header-service-bar/index.js';

import cartPresentation from './modules/cart-presentation/index.js';
import orderDetail from './modules/order-detail/index.js';
import productCompact from './modules/product-compact/index.js';
import productPhotos from './modules/product-photos/index.js';
import productDownloads from './modules/product-downloads/index.js';
import sidebarSupport from './modules/sidebar-support/index.js';

// Prepare buyable cards before DOMContentLoaded and after streaming/AJAX inserts.
prepareQuantities();

// Register every module here. Order = init order.
// qty-picker before cart-count: the badge goes into the button the qty field sits next to.
start([
  headerServiceBar,
  footerContacts,
  sidebarSupport,
  footerMenu,
  instagram,
  partnersSlider,
  cartPresentation,
  orderDetail,
  productCompact,
  productPhotos,
  productDownloads,
  informationMessage,
  carouselSwipe,
  homepageCategories,
  menuCardClick,
  sidebarActivePath,
  productTextCleanup,
  categoryFilterCompact,
  footerPayments,
  emptyCart,
  gallerySwipe,
  categoryBestsellersSidebar,
  listView,
  qtyPicker,
  cartCount,
  cartModalSpeed,
  mobileCategoryControls,
  auditPreview,
  socialIcons,
]);
