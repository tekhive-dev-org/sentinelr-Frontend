
import SectionCard from '../users/SectionCard';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';

import styles from './SubscriptionInvoices.module.css';

const STATUS_STYLE = {
  paid: styles.statusPaid,
  open: styles.statusOpen,
  void: styles.statusVoid,
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatAmount(amount, currency) {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'USD').toUpperCase(),
    minimumFractionDigits: 2,
  }).format(amount);
}

export default function SubscriptionInvoices({ invoices, isLoading }) {
  const isEmpty = !invoices || !Array.isArray(invoices) || invoices.length === 0;

  return (
    <SectionCard
      title="Invoices"
      icon={DescriptionOutlinedIcon}
      isLoading={isLoading}
      isEmpty={isEmpty}
      emptyText="No invoices available"
    >
      {!isEmpty && (
        <div className={styles.list}>
          {invoices.map((invoice, idx) => {
            const status = invoice.status?.toLowerCase();
            const pillClass = STATUS_STYLE[status] || '';

            return (
              <div key={invoice.id || idx} className={styles.item}>
                <div className={styles.itemLeft}>
                  <span className={styles.invoiceNumber}>
                    {invoice.number || `Invoice #${invoice.id || idx + 1}`}
                  </span>
                  <div className={styles.itemMeta}>
                    <span>{formatDate(invoice.date || invoice.createdAt)}</span>
                    <span
                      className={`${styles.statusPill} ${pillClass}`}
                    >
                      {invoice.status || 'unknown'}
                    </span>
                  </div>
                </div>

                <div className={styles.itemRight}>
                  <span className={styles.amount}>
                    {formatAmount(invoice.amount, invoice.currency)}
                  </span>

                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
