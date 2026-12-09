'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { Icon } from './icons';
import { whatsappLink, type PublicFleetItem } from '@/lib/site';

interface FleetGalleryProps {
  fleet: PublicFleetItem[];
}

type CategoryFilter = 'ALL' | 'BIG_BUS' | 'MEDIUM_BUS' | 'SLEEPER_LUXURY';
type ViewMode = 'SLIDER' | 'GRID';

export function FleetGallery({ fleet }: FleetGalleryProps) {
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('SLIDER');
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [selectedBus, setSelectedBus] = useState<PublicFleetItem | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);

  const sliderRef = useRef<HTMLDivElement>(null);

  // Category filtering logic
  const filteredFleet = useMemo(() => {
    return fleet.filter((bus) => {
      if (category === 'ALL') return true;
      if (category === 'BIG_BUS') return bus.vehicleType === 'BIG_BUS';
      if (category === 'MEDIUM_BUS') return bus.vehicleType === 'MEDIUM_BUS';
      if (category === 'SLEEPER_LUXURY') {
        const hasSleeperOrLuxury = bus.seatClasses?.some((sc) =>
          sc.className.includes('SLEEPER') || sc.className.includes('LUXURY'),
        );
        return hasSleeperOrLuxury;
      }
      return true;
    });
  }, [fleet, category]);

  // Counts for tabs
  const counts = useMemo(() => {
    const big = fleet.filter((b) => b.vehicleType === 'BIG_BUS').length;
    const med = fleet.filter((b) => b.vehicleType === 'MEDIUM_BUS').length;
    const slp = fleet.filter((b) =>
      b.seatClasses?.some(
        (sc) =>
          sc.className.includes('SLEEPER') || sc.className.includes('LUXURY'),
      ),
    ).length;
    return {
      ALL: fleet.length,
      BIG_BUS: big,
      MEDIUM_BUS: med,
      SLEEPER_LUXURY: slp,
    };
  }, [fleet]);

  // Reset pagination when category changes
  const handleCategoryChange = (cat: CategoryFilter) => {
    setCategory(cat);
    setVisibleCount(6);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  // Slider navigation
  const scrollSlider = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    const scrollAmount = 360;
    sliderRef.current.scrollBy({
      left: direction === 'right' ? scrollAmount : -scrollAmount,
      behavior: 'smooth',
    });
  };

  // Modal handlers
  const openModal = (bus: PublicFleetItem) => {
    setSelectedBus(bus);
    setActivePhotoIndex(0);
  };

  const closeModal = () => {
    setSelectedBus(null);
  };

  const nextPhoto = useCallback(() => {
    if (!selectedBus || !selectedBus.images || selectedBus.images.length <= 1) return;
    setActivePhotoIndex((prev) => (prev + 1) % selectedBus.images.length);
  }, [selectedBus]);

  const prevPhoto = useCallback(() => {
    if (!selectedBus || !selectedBus.images || selectedBus.images.length <= 1) return;
    setActivePhotoIndex((prev) =>
      prev === 0 ? selectedBus.images.length - 1 : prev - 1,
    );
  }, [selectedBus]);

  // ESC and Arrow keys for modal
  useEffect(() => {
    if (!selectedBus) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowRight') nextPhoto();
      else if (e.key === 'ArrowLeft') prevPhoto();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [selectedBus, nextPhoto, prevPhoto]);

  // Render Card item
  const renderCard = (bus: PublicFleetItem, index: number, isSlider = false) => {
    const primaryImage =
      bus.images && bus.images.length > 0 ? bus.images[0].url : '/images/hero-bus.webp';
    const imageCaption =
      bus.images && bus.images.length > 0
        ? bus.images[0].caption
        : `${bus.code} - ${bus.nickname}`;

    const photoCount = bus.images ? bus.images.length : 1;

    const seatConfigText =
      bus.seatClasses && bus.seatClasses.length > 0
        ? bus.seatClasses
            .map(
              (sc) =>
                `${sc.className.replace(/_/g, ' ')}${
                  sc.layout ? ` (${sc.layout})` : ''
                }`,
            )
            .join(' + ')
        : `${bus.capacity} Kursi`;

    const waMessage = `Halo SS Travelink, saya ingin tanya ketersediaan unit ${bus.code} (${bus.nickname}) untuk jadwal perjalanan kami.`;

    return (
      <article
        key={bus.code || index}
        className={`fleet-card cursor-pointer group ${
          isSlider ? 'fleet-slider-card' : ''
        }`}
      >
        <div
          onClick={() => openModal(bus)}
          className="fleet-image-link relative"
          role="button"
          tabIndex={0}
          aria-label={`Buka foto bus ${bus.code}`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openModal(bus);
            }
          }}
        >
          <Image
            src={primaryImage}
            alt={imageCaption || `Bus ${bus.code}`}
            fill
            sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 380px"
            className="fleet-image group-hover:scale-105 transition-transform duration-500"
          />

          <span className="fleet-count">
            {bus.code} • {bus.plateNumber}
          </span>

          <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-mono font-bold border border-white/20">
            <Icon name="image" size={13} />
            <span>{photoCount} Foto</span>
          </div>

          <span className="fleet-image-arrow group-hover:bg-amber-400 transition-colors">
            <Icon name="arrow" size={18} />
          </span>
        </div>

        <div className="fleet-card-body flex flex-col justify-between flex-1">
          <div>
            <p className="card-kicker">
              {bus.vehicleType === 'BIG_BUS' ? 'BIG BUS' : 'MEDIUM BUS'} • {bus.capacity} SEATS
            </p>
            <h3
              onClick={() => openModal(bus)}
              className="hover:text-amber-700 transition-colors cursor-pointer"
            >
              {bus.code} - {bus.nickname}
            </h3>
            <p className="fleet-summary">
              {imageCaption && imageCaption !== `${bus.code} - ${bus.nickname}` ? (
                <span className="block text-slate-700 font-medium mb-1">
                  {imageCaption}
                </span>
              ) : null}
              Kelas: {seatConfigText}. Kabin ber-AC, reclining seat, dan suspensi udara halus.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openModal(bus)}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 hover:text-amber-700 transition-colors"
            >
              <Icon name="image" size={15} />
              <span>Lihat Detail Foto</span>
            </button>

            <a
              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 transition-colors"
              href={whatsappLink(waMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Cek WA</span>
              <Icon name="arrow" size={13} />
            </a>
          </div>
        </div>
      </article>
    );
  };

  return (
    <>
      {/* 1. FILTER TABS & VIEW CONTROLS BAR (COMBINED OPTION B & A/C) */}
      <div className="fleet-controls-bar">
        {/* CATEGORY TABS (OPTION B) */}
        <div className="fleet-tabs">
          <button
            type="button"
            onClick={() => handleCategoryChange('ALL')}
            className={`fleet-tab-btn ${category === 'ALL' ? 'active' : ''}`}
          >
            <span>Semua Armada</span>
            <span className="badge-count">{counts.ALL}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange('BIG_BUS')}
            className={`fleet-tab-btn ${category === 'BIG_BUS' ? 'active' : ''}`}
          >
            <span>Big Bus</span>
            <span className="badge-count">{counts.BIG_BUS}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange('MEDIUM_BUS')}
            className={`fleet-tab-btn ${category === 'MEDIUM_BUS' ? 'active' : ''}`}
          >
            <span>Medium Bus</span>
            <span className="badge-count">{counts.MEDIUM_BUS}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange('SLEEPER_LUXURY')}
            className={`fleet-tab-btn ${category === 'SLEEPER_LUXURY' ? 'active' : ''}`}
          >
            <span>Sleeper & Luxury</span>
            <span className="badge-count">{counts.SLEEPER_LUXURY}</span>
          </button>
        </div>

        {/* VIEW MODE SWITCHER (CAROUSEL SLIDER VS EXPANDABLE GRID) */}
        <div className="flex items-center gap-2">
          {viewMode === 'SLIDER' && (
            <div className="hidden sm:flex items-center gap-1 mr-2">
              <button
                type="button"
                onClick={() => scrollSlider('left')}
                className="w-8 h-8 rounded-full border border-slate-300 hover:border-amber-500 bg-white flex items-center justify-center text-slate-700 hover:text-amber-700 transition-colors shadow-xs"
                aria-label="Geser ke kiri"
              >
                <Icon name="chevron-left" size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollSlider('right')}
                className="w-8 h-8 rounded-full border border-slate-300 hover:border-amber-500 bg-white flex items-center justify-center text-slate-700 hover:text-amber-700 transition-colors shadow-xs"
                aria-label="Geser ke kanan"
              >
                <Icon name="chevron-right" size={18} />
              </button>
            </div>
          )}

          <div className="fleet-view-toggle">
            <button
              type="button"
              onClick={() => setViewMode('SLIDER')}
              className={`fleet-toggle-btn ${viewMode === 'SLIDER' ? 'active' : ''}`}
              title="Mode Geser Horizontal (Hemat Ruang)"
            >
              <Icon name="slider" size={16} />
              <span>Slider</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`fleet-toggle-btn ${viewMode === 'GRID' ? 'active' : ''}`}
              title="Mode Grid Terstruktur"
            >
              <Icon name="grid" size={16} />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2A. MODE CAROUSEL / SLIDER (OPTION C) */}
      {viewMode === 'SLIDER' ? (
        <div className="relative">
          <div ref={sliderRef} className="fleet-slider-track">
            {filteredFleet.map((bus, idx) => renderCard(bus, idx, true))}
          </div>

          <div className="flex items-center justify-between text-xs text-muted mt-3 pt-1">
            <span className="font-mono text-[11px]">
              Menampilkan {filteredFleet.length} unit armada • Geser kartu untuk melihat unit lain
            </span>
            <div className="flex sm:hidden items-center gap-2">
              <button
                type="button"
                onClick={() => scrollSlider('left')}
                className="px-2.5 py-1 text-xs border rounded bg-white text-slate-700"
              >
                ◀ Geser
              </button>
              <button
                type="button"
                onClick={() => scrollSlider('right')}
                className="px-2.5 py-1 text-xs border rounded bg-white text-slate-700"
              >
                Geser ▶
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 2B. MODE PROGRESSIVE GRID (OPTION A) */
        <div>
          <div className="fleet-grid">
            {filteredFleet
              .slice(0, visibleCount)
              .map((bus, idx) => renderCard(bus, idx, false))}
          </div>

          {/* PROGRESSIVE EXPANSION BUTTONS */}
          <div className="mt-8 text-center flex flex-col sm:flex-row items-center justify-center gap-3">
            {visibleCount < filteredFleet.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 6)}
                className="button button-gold text-xs h-10 px-6 shadow-sm"
              >
                <span>Muat Lebih Banyak (+6 Unit)</span>
                <Icon name="arrow" size={16} />
              </button>
            )}

            {visibleCount < filteredFleet.length && (
              <button
                type="button"
                onClick={() => setVisibleCount(filteredFleet.length)}
                className="button button-outline text-xs h-10 px-5 text-slate-700 border-slate-300 hover:border-amber-600"
              >
                <span>Tampilkan Seluruh {filteredFleet.length} Unit</span>
              </button>
            )}

            {visibleCount > 6 && (
              <button
                type="button"
                onClick={() => setVisibleCount(6)}
                className="button button-outline text-xs h-10 px-4 text-slate-500 border-slate-200 hover:border-slate-400"
              >
                <span>Persempit Tampilan (6 Unit)</span>
              </button>
            )}
          </div>

          <p className="text-center text-xs text-muted mt-3 font-mono">
            Menampilkan {Math.min(visibleCount, filteredFleet.length)} dari {filteredFleet.length} armada
          </p>
        </div>
      )}

      {/* 3. INTERACTIVE POP-UP MODAL (OPTION 1) */}
      {selectedBus && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-bus-title"
        >
          <div
            className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-800/50">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700/50">
                  {selectedBus.code}
                </span>
                <div>
                  <h3
                    id="modal-bus-title"
                    className="font-bold text-base text-slate-900 dark:text-white leading-tight"
                  >
                    {selectedBus.nickname}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Plat No: {selectedBus.plateNumber} •{' '}
                    {selectedBus.vehicleType === 'BIG_BUS' ? 'Big Bus' : 'Medium Bus'} •{' '}
                    {selectedBus.capacity} Penumpang
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
                aria-label="Tutup galeri"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            {/* MODAL BODY */}
            <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5">
              {/* MAIN PHOTO DISPLAY */}
              <div className="relative aspect-16/9 sm:aspect-21/9 w-full bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-800 shadow-inner">
                {selectedBus.images && selectedBus.images[activePhotoIndex] ? (
                  <Image
                    src={selectedBus.images[activePhotoIndex].url}
                    alt={
                      selectedBus.images[activePhotoIndex].caption ||
                      `Foto bus ${selectedBus.code}`
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 900px"
                    className="object-cover transition-opacity duration-300"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                    Foto tidak tersedia
                  </div>
                )}

                {/* PREV / NEXT ARROWS */}
                {selectedBus.images && selectedBus.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevPhoto}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all backdrop-blur-xs border border-white/20 shadow-lg"
                      aria-label="Foto sebelumnya"
                    >
                      <Icon name="chevron-left" size={22} />
                    </button>

                    <button
                      type="button"
                      onClick={nextPhoto}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all backdrop-blur-xs border border-white/20 shadow-lg"
                      aria-label="Foto berikutnya"
                    >
                      <Icon name="chevron-right" size={22} />
                    </button>
                  </>
                )}

                {/* CURRENT CAPTION OVERLAY */}
                {selectedBus.images && selectedBus.images[activePhotoIndex] && (
                  <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 bg-linear-to-t from-black/85 via-black/40 to-transparent text-white flex items-center justify-between gap-4">
                    <p className="text-xs sm:text-sm font-medium drop-shadow-sm">
                      {selectedBus.images[activePhotoIndex].caption ||
                        `Foto ${activePhotoIndex + 1} dari ${selectedBus.images.length}`}
                    </p>
                    <span className="text-[11px] font-mono text-white/80 shrink-0">
                      {activePhotoIndex + 1} / {selectedBus.images.length}
                    </span>
                  </div>
                )}
              </div>

              {/* THUMBNAIL STRIP */}
              {selectedBus.images && selectedBus.images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {selectedBus.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`relative w-24 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                        activePhotoIndex === idx
                          ? 'border-amber-500 scale-102 shadow-md'
                          : 'border-slate-200 dark:border-zinc-700 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.caption || `Thumbnail ${idx + 1}`}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* SPECIFICATIONS & DETAILS */}
              <div className="bg-slate-50 dark:bg-zinc-800/50 rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-white/5 space-y-3">
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Icon name="bus" size={18} />
                  <span>Spesifikasi & Konfigurasi Kabin</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-400 block text-[10px]">Nomor Lambung</span>
                    <strong className="text-slate-800 dark:text-slate-100 font-mono">
                      {selectedBus.code}
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-400 block text-[10px]">Plat Nomor</span>
                    <strong className="text-slate-800 dark:text-slate-100 font-mono">
                      {selectedBus.plateNumber}
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-400 block text-[10px]">Kapasitas Total</span>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {selectedBus.capacity} Penumpang
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                    <span className="text-slate-400 block text-[10px]">Tipe Armada</span>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {selectedBus.vehicleType === 'BIG_BUS' ? 'Big Bus HD' : 'Medium Bus'}
                    </strong>
                  </div>
                </div>

                {selectedBus.seatClasses && selectedBus.seatClasses.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                      Kelas Tempat Duduk di Unit Ini:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selectedBus.seatClasses.map((sc, i) => (
                        <div
                          key={i}
                          className="px-3 py-1.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-2"
                        >
                          <Icon name="seat" size={14} />
                          <span>
                            {sc.className.replace(/_/g, ' ')} ({sc.seatCapacity} Kursi)
                          </span>
                          {sc.layout && (
                            <span className="text-[10px] font-mono bg-white dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700">
                              Layout {sc.layout}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* MODAL FOOTER */}
            <div className="px-5 py-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-800/50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500 text-center sm:text-left">
                Ingin reservasi atau cek ketersediaan unit ini untuk tanggal acara Anda?
              </p>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={closeModal}
                  className="button button-outline text-xs h-10 px-4 text-slate-700 border-slate-300 w-full sm:w-auto"
                >
                  Tutup
                </button>

                <a
                  className="button button-gold text-xs h-10 px-5 gap-2 w-full sm:w-auto"
                  href={whatsappLink(
                    `Halo SS Travelink, saya ingin reservasi/tanya ketersediaan armada ${selectedBus.code} (${selectedBus.nickname}) untuk rencana perjalanan kami.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="whatsapp" size={17} />
                  <span>Chat Reservasi {selectedBus.code}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
