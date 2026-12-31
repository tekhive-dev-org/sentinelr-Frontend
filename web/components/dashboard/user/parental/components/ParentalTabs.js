import React from 'react';
import AppsRoundedIcon from '@mui/icons-material/AppsRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import styles from '../ParentalControl.module.css';

const TABS = [
  { id: 'apps', label: 'Apps', icon: <AppsRoundedIcon /> },
  { id: 'web', label: 'Web', icon: <LanguageRoundedIcon /> },
];

export default function ParentalTabs({ activeTab, onChange }) {
  return (
    <div className={styles.parentalTabs} role="tablist" aria-label="Parental control sections">
      {TABS.map(tab => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          className={activeTab === tab.id ? styles.parentalTabActive : styles.parentalTab}
          onClick={() => onChange(tab.id)}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}
