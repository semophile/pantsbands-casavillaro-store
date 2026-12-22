import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { SortMode } from '../types/catalog';

interface FilterSheetProps {
  open: boolean;
  brands: { name: string; count: number }[];
  sizes: { name: string; count: number }[];
  selectedBrand: string;
  selectedSize: string;
  onlyMint: boolean;
  sortMode: SortMode;
  resultCount: number;
  onSelectBrand: (brand: string) => void;
  onSelectSize: (size: string) => void;
  onToggleMint: () => void;
  onSelectSort: (mode: SortMode) => void;
  onReset: () => void;
  onClose: () => void;
}

export const FilterSheet: React.FC<FilterSheetProps> = ({
  open,
  brands,
  sizes,
  selectedBrand,
  selectedSize,
  onlyMint,
  sortMode,
  resultCount,
  onSelectBrand,
  onSelectSize,
  onToggleMint,
  onSelectSort,
  onReset,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="filter-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="filter-sheet-head">
          <h3>Фильтры и сортировка</h3>
          <div className="filter-head-actions">
            <button type="button" className="text-reset-btn" onClick={onReset}>
              <RotateCcw size={14} />
              <span>Сбросить</span>
            </button>
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Закрыть"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="filter-sheet-body">
          {/* Sort */}
          <div className="filter-group">
            <div className="filter-label">Сортировка</div>
            <div className="filter-chips-wrap">
              {(
                [
                  ['newest', 'Сначала новинки'],
                  ['price_asc', 'Сначала дешевле'],
                  ['price_desc', 'Сначала дороже'],
                ] as [SortMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`filter-chip ${sortMode === mode ? 'is-selected' : ''}`}
                  onClick={() => onSelectSort(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Condition toggle */}
          <div className="filter-group">
            <label className="mint-toggle-row">
              <div>
                <strong>Только идеальное состояние (10/10)</strong>
                <span>Без нюансов и следов носки</span>
              </div>
              <input
                type="checkbox"
                checked={onlyMint}
                onChange={onToggleMint}
                className="mint-checkbox"
              />
            </label>
          </div>

          {/* Sizes */}
          <div className="filter-group">
            <div className="filter-label">Размер</div>
            <div className="filter-chips-wrap">
              <button
                type="button"
                className={`filter-chip ${selectedSize === '' ? 'is-selected' : ''}`}
                onClick={() => onSelectSize('')}
              >
                Любой
              </button>
              {sizes.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  className={`filter-chip ${selectedSize === s.name ? 'is-selected' : ''}`}
                  onClick={() => onSelectSize(selectedSize === s.name ? '' : s.name)}
                >
                  {s.name} <span className="chip-num">{s.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Brands */}
          <div className="filter-group">
            <div className="filter-label">Бренд</div>
            <div className="filter-chips-wrap">
              <button
                type="button"
                className={`filter-chip ${selectedBrand === '' ? 'is-selected' : ''}`}
                onClick={() => onSelectBrand('')}
              >
                Все бренды
              </button>
              {brands.map((b) => (
                <button
                  key={b.name}
                  type="button"
                  className={`filter-chip ${selectedBrand === b.name ? 'is-selected' : ''}`}
                  onClick={() => onSelectBrand(selectedBrand === b.name ? '' : b.name)}
                >
                  {b.name} <span className="chip-num">{b.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-sheet-footer">
          <button type="button" className="apply-filter-btn" onClick={onClose}>
            Показать {resultCount} позиций
          </button>
        </div>
      </div>
    </div>
  );
};
