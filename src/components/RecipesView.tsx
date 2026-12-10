import {
  AlertTriangle,
  Check,
  ChefHat,
  Circle,
  Clock,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ANTI_GASPI_RECIPES } from '../data/seedData';
import { FridgeItem, RecipeMatch } from '../types/smartmeal';
import {
  getFreshnessMeta,
  getUrgentItems,
  matchRecipesToFridge,
} from '../utils/fridgeLogic';

interface RecipesViewProps {
  items: FridgeItem[];
}

export function RecipesView({ items }: RecipesViewProps) {
  const urgentItems = getUrgentItems(items);
  const [matches, setMatches] = useState<RecipeMatch[]>(() =>
    matchRecipesToFridge(ANTI_GASPI_RECIPES, items)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationCount, setGenerationCount] = useState(0);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeMatch | null>(null);

  // Keep matches synchronized if inventory changes
  useEffect(() => {
    setMatches(matchRecipesToFridge(ANTI_GASPI_RECIPES, items));
  }, [items]);

  // Close modal on Escape
  useEffect(() => {
    if (!selectedRecipe) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedRecipe(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRecipe]);

  function handleGenerateIdeas() {
    setIsGenerating(true);
    setTimeout(() => {
      const nextMatches = matchRecipesToFridge(ANTI_GASPI_RECIPES, items);
      // Slight deterministic rotation when user re-clicks to explore variations
      if (generationCount % 2 === 1 && nextMatches.length === 3) {
        setMatches([nextMatches[1], nextMatches[2], nextMatches[0]]);
      } else {
        setMatches(nextMatches);
      }
      setGenerationCount((c) => c + 1);
      setIsGenerating(false);
    }, 350);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900">
          Recettes IA Anti-Gaspi
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Suggestions adaptées automatiquement aux aliments présents dans votre réfrigérateur.
        </p>
      </div>

      {/* Urgent Ingredients Priority Strip */}
      <section
        aria-label="Produits urgents à consommer"
        className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <h2 className="text-sm font-display font-semibold text-slate-900">
                Ingrédients prioritaires (moins de 3 jours)
              </h2>
            </div>

            {urgentItems.length === 0 ? (
              <p className="text-sm text-slate-600">
                Aucun produit critique actuellement. Les recettes ci-dessous utilisent vos ingrédients disponibles.
              </p>
            ) : (
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {urgentItems.map((item) => {
                  const meta = getFreshnessMeta(item.expirationDate);
                  return (
                    <li
                      key={item.id}
                      className="inline-flex items-center gap-1.5 text-sm text-amber-800 font-medium"
                    >
                      <span className="font-semibold text-slate-900">{item.name}</span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="text-xs font-semibold text-amber-700 tabular-nums">
                        {meta.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={handleGenerateIdeas}
            disabled={isGenerating}
            className="w-full lg:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              {isGenerating
                ? 'Analyse du frigo…'
                : 'Générer des recettes anti-gaspi'}
            </span>
          </button>
        </div>
      </section>

      {/* 3 Adapted Recipe Cards */}
      <section aria-label="Idées recettes proposées" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {matches.map((match) => (
          <article
            key={match.recipe.id}
            data-testid="recipe-card"
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg tabular-nums">
                    <ChefHat className="h-3.5 w-3.5" />
                    <span>{match.matchPercentage} % dans votre frigo</span>
                  </span>
                  {match.urgentMatchesCount > 0 && (
                    <span className="text-xs font-medium text-amber-700 tabular-nums whitespace-nowrap">
                      {match.urgentMatchesCount} urgent
                      {match.urgentMatchesCount > 1 ? 's' : ''} sauvé
                      {match.urgentMatchesCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-display font-bold text-slate-900 leading-snug">
                  {match.recipe.title}
                </h3>

                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1.5 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {match.recipe.prepMinutes} min
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{match.recipe.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {match.recipe.servings} pers.
                  </span>
                </div>

                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  {match.recipe.description}
                </p>
              </div>

              {/* Ingredient Match Checklist */}
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Ingrédients ({match.inFridgeCount}/{match.totalIngredients} disponibles)
                </p>
                <ul className="space-y-1.5">
                  {match.ingredients.map((ing) => (
                    <li
                      key={ing.name}
                      className={`flex items-start justify-between gap-2 text-xs ${
                        ing.inFridge ? 'text-emerald-800 font-medium' : 'text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {ing.inFridge ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                        )}
                        <span className="truncate">{ing.name}</span>
                      </span>
                      <span className="tabular-nums shrink-0">{ing.amount}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedRecipe(match)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold transition-colors duration-150 cursor-pointer"
            >
              Voir les étapes de préparation
            </button>
          </article>
        ))}
      </section>

      {/* Preparation Steps Modal */}
      {selectedRecipe && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSelectedRecipe(null)}
        >
          <div
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-6 shadow-xl max-h-[85vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {selectedRecipe.matchPercentage} % des ingrédients déjà dans le frigo
                </p>
                <h2
                  id="recipe-modal-title"
                  className="text-xl font-display font-bold text-slate-900 mt-1"
                >
                  {selectedRecipe.recipe.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {selectedRecipe.recipe.prepMinutes} min · {selectedRecipe.recipe.difficulty} ·{' '}
                  {selectedRecipe.recipe.servings} personnes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                aria-label="Fermer la recette"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-display font-semibold text-slate-900">
                Étapes de préparation
              </h3>
              <ol className="space-y-3">
                {selectedRecipe.recipe.steps.map((step, index) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="h-6 w-6 rounded-lg bg-emerald-50 text-emerald-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => setSelectedRecipe(null)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
