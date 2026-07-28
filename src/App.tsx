import React, { useState, useEffect } from 'react';
import { CoverPage } from './components/CoverPage';
import { PromptList } from './components/PromptList';
import { AIPromptGeneratorModal } from './components/AIPromptGeneratorModal';
import { ExportModal } from './components/ExportModal';

export default function App() {
  const [currentView, setCurrentView] = useState<'cover' | 'explore'>('cover');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Persistent Favorites
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('promptiq_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('promptiq_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed to save favorites:', e);
    }
  }, [favorites]);

  const handleToggleFavorite = (id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectCategoryFromCover = (catId: number) => {
    setSelectedCategoryId(catId);
    setCurrentView('explore');
  };

  return (
    <div className="min-h-screen bg-[#070d1e] text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {currentView === 'cover' ? (
        <CoverPage
          onStartExplore={() => {
            setSelectedCategoryId(null);
            setCurrentView('explore');
          }}
          onOpenGenerator={() => setIsGeneratorOpen(true)}
          onOpenExport={() => setIsExportOpen(true)}
          onSelectCategory={handleSelectCategoryFromCover}
        />
      ) : (
        <PromptList
          initialCategoryId={selectedCategoryId}
          onBackToHome={() => setCurrentView('cover')}
          onOpenGenerator={() => setIsGeneratorOpen(true)}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* AI Custom Prompt Generator Modal */}
      <AIPromptGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
      />

      {/* Export Pack Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
