import { BoonId } from '../game/types';
import { UpgradeFamily } from '../game/upgrades';

interface UpgradeFamilyIconProps {
  family: UpgradeFamily;
  color: string;
  className?: string;
}

export const FAMILY_LABELS_AR: Record<UpgradeFamily, string> = {
  blade: 'النصل',
  crescent: 'الهلال',
  lightning: 'الرعد',
  ember: 'الجمر',
  shadow: 'الظلال',
  gale: 'الريح',
  bell: 'الجرس',
  vitality: 'العافية',
  tempest: 'العاصفة',
  orbit: 'المدار',
  crit: 'الحسم',
  fortune: 'البركة',
};

export function UpgradeFamilyIcon({ family, color, className = 'w-7 h-7' }: UpgradeFamilyIconProps) {
  switch (family) {
    case 'blade':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M6 26L25 7M19 6H26V13" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 16.5L15.5 23.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="25" cy="7" r="2.2" fill={color} />
        </svg>
      );
    case 'crescent':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9 6C17.5 8.5 20.5 16 14 26" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M16.5 6C24.5 8.5 27.5 16 21 26" stroke={color} strokeWidth="2.1" strokeLinecap="round" opacity="0.72" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M18.5 3.5L7.5 17H16L13 28.5L24.5 14H16.5L18.5 3.5Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" fill={color} fillOpacity="0.16" />
        </svg>
      );
    case 'ember':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4L19.5 11.5L28 10L22 16L27 23L18.5 21L16 28L13.5 21L5 23L10 16L4 10L12.5 11.5L16 4Z" stroke={color} strokeWidth="2.1" strokeLinejoin="round" fill={color} fillOpacity="0.14" />
          <circle cx="16" cy="16" r="3" fill={color} />
        </svg>
      );
    case 'shadow':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="11.5" cy="12.5" r="4.5" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.16" />
          <path d="M4.5 25.5C4.5 21.3 7.6 18.5 11.5 18.5C15.4 18.5 18.5 21.3 18.5 25.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21.5" cy="11" r="3.6" stroke={color} strokeWidth="1.9" opacity="0.72" />
          <path d="M19 17.5C23 17.5 26.5 20.2 26.5 24" stroke={color} strokeWidth="1.9" strokeLinecap="round" opacity="0.72" />
        </svg>
      );
    case 'gale':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 12.5H19.5C22.2 12.5 24.2 10.5 24.2 8.2C24.2 6.2 22.6 4.8 20.6 4.8" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M4.5 19H23C25.5 19 27.2 20.6 27.2 22.6C27.2 24.6 25.5 26.2 23.4 26.2" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M7.5 25.5H16" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6C11.6 6 8.5 9.6 8.5 14.5V20L6 23H26L23.5 20V14.5C23.5 9.6 20.4 6 16 6Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" fill={color} fillOpacity="0.14" />
          <circle cx="16" cy="26.2" r="2.2" fill={color} />
          <path d="M16 3V6" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'vitality':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 25.5C16 25.5 5.5 19.4 5.5 12.2C5.5 8.9 8.1 6.7 11.1 6.7C13.3 6.7 15 8 16 9.8C17 8 18.7 6.7 20.9 6.7C23.9 6.7 26.5 8.9 26.5 12.2C26.5 19.4 16 25.5 16 25.5Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" fill={color} fillOpacity="0.18" />
          <path d="M16 12V19M12.5 15.5H19.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'tempest':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" stroke={color} strokeWidth="2.3" strokeDasharray="5 3" />
          <circle cx="16" cy="16" r="4" fill={color} />
          <path d="M16 2.5V5.5M16 26.5V29.5M2.5 16H5.5M26.5 16H29.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'orbit':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="11.5" ry="5.5" transform="rotate(-28 16 16)" stroke={color} strokeWidth="2" opacity="0.85" />
          <ellipse cx="16" cy="16" rx="11.5" ry="5.5" transform="rotate(28 16 16)" stroke={color} strokeWidth="2" opacity="0.6" />
          <circle cx="16" cy="16" r="3" fill={color} />
          <circle cx="25.5" cy="11" r="2.2" fill={color} />
          <circle cx="6.5" cy="21" r="2.2" fill={color} />
        </svg>
      );
    case 'crit':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="8.5" stroke={color} strokeWidth="2.2" />
          <circle cx="16" cy="16" r="2.8" fill={color} />
          <path d="M16 3V8.5M16 23.5V29M3 16H8.5M23.5 16H29" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'fortune':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4L26 16L16 28L6 16L16 4Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" fill={color} fillOpacity="0.16" />
          <path d="M16 9.5L21 16L16 22.5L11 16L16 9.5Z" stroke={color} strokeWidth="1.7" opacity="0.85" />
        </svg>
      );
  }
}

interface BoonIconProps {
  id: BoonId;
  color: string;
  className?: string;
}

export function BoonIcon({ id, color, className = 'w-7 h-7' }: BoonIconProps) {
  switch (id) {
    case 'sunsteel':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M7 25L24 8M18 7H25V14" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 17L15 23" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="8" r="2.2" fill={color} />
        </svg>
      );
    case 'gale':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 13H19C21.8 13 24 10.8 24 8.5C24 6.6 22.5 5 20.6 5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M5 19H23C25.5 19 27 20.6 27 22.5C27 24.4 25.5 26 23.5 26" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M8 25H16" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'iron_bell':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6C11.6 6 8.5 9.6 8.5 14.5V20L6 23H26L23.5 20V14.5C23.5 9.6 20.4 6 16 6Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" />
          <circle cx="16" cy="26" r="2.2" fill={color} />
          <path d="M16 3V6" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'twin_crescent':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9 7C17 9 20 16 14 25" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 7C24 9 27 16 21 25" stroke={color} strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
        </svg>
      );
    case 'maple_siphon':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 5L19 12L26 11L21 16L24 23L16 20L8 23L11 16L6 11L13 12L16 5Z" stroke={color} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M16 20V27" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'ghost_step':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="19" cy="16" r="6" stroke={color} strokeWidth="2.3" />
          <path d="M6 12H11M4 16H10M6 20H11" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19" cy="16" r="2" fill={color} />
        </svg>
      );
    case 'thunder_ring':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M18 4L8 17H16L13 28L24 14H16L18 4Z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'lotus_heart':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 25C16 25 6 19.2 6 12.2C6 9.1 8.4 7 11.2 7C13.3 7 15 8.2 16 9.9C17 8.2 18.7 7 20.8 7C23.6 7 26 9.1 26 12.2C26 19.2 16 25 16 25Z" stroke={color} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M16 12V19M12.5 15.5H19.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'tempest_soul':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" stroke={color} strokeWidth="2.2" strokeDasharray="5 3" />
          <circle cx="16" cy="16" r="4" fill={color} />
          <path d="M16 3V6M16 26V29M3 16H6M26 16H29" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'ember_nova':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4L19.5 11.5L28 10L22 16L27 23L18.5 21L16 28L13.5 21L5 23L10 16L4 10L12.5 11.5L16 4Z" stroke={color} strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="3" fill={color} />
        </svg>
      );
    case 'crimson_siphon':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 5C16 5 8 13.5 8 19.2C8 23.8 11.6 27 16 27C20.4 27 24 23.8 24 19.2C24 13.5 16 5 16 5Z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M13 18.5L16 14L19 18.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shadow_lord':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="13" r="4.5" stroke={color} strokeWidth="2.1" />
          <path d="M5 25C5 21.1 8.1 18.5 12 18.5C15.9 18.5 19 21.1 19 25" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="21" cy="11.5" r="3.6" stroke={color} strokeWidth="1.9" opacity="0.72" />
          <path d="M19 17.5C22.8 17.5 26 20 26 23.5" stroke={color} strokeWidth="1.9" strokeLinecap="round" opacity="0.72" />
        </svg>
      );
  }
}
