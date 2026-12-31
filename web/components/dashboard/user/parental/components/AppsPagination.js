import React, { useEffect, useState } from 'react';
import styles from '../ParentalControl.module.css';

export default function AppsPagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize));

  useEffect(() => {
    setPageSizeInput(String(pageSize));
  }, [pageSize]);

  const commitPageSize = () => {
    const nextValue = pageSizeInput.trim();
    if (!nextValue) {
      setPageSizeInput(String(pageSize));
      return;
    }
    const parsedValue = Number(nextValue);
    if (!Number.isFinite(parsedValue)) {
      setPageSizeInput(String(pageSize));
      return;
    }
    const normalizedValue = Math.min(100, Math.max(5, Math.floor(parsedValue)));
    setPageSizeInput(String(normalizedValue));
    onPageSizeChange(normalizedValue);
  };

  const handlePageSizeKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitPageSize();
      event.currentTarget.blur();
    }
  };

  return (
    <div className={styles.appsPagination}>
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        Previous
      </button>
      <span>Page {page} of {totalPages}</span>
      <label className={styles.pageSizeField}>
        <span>Apps per page</span>
        <input
          type="number"
          min="5"
          max="100"
          step="1"
          inputMode="numeric"
          value={pageSizeInput}
          aria-label="Apps per page, from 5 to 100"
          onChange={(event) => setPageSizeInput(event.target.value)}
          onBlur={commitPageSize}
          onKeyDown={handlePageSizeKeyDown}
        />
      </label>
      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
      >
        Next
      </button>
    </div>
  );
}
