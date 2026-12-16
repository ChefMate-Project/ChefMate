"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircle, faCheckCircle } from "@fortawesome/free-regular-svg-icons";
import { faCartShopping, faCheck } from "@fortawesome/free-solid-svg-icons";
import { Recipe } from "../types";
import { RefObject } from "react";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { useCart } from "../../context/CartContext";

interface RecipeIngredientsProps {
  recipe: Recipe;
  checkedIngredients: boolean[];
  toggleIngredientCheck: (index: number) => void;
  ingredientsRef: RefObject<HTMLDivElement>;
  isUserAdmin?: boolean;
  loadingIngredientsDirections?: boolean;
  handleRegenerateIngredientsDirections?: () => void;
}

export const RecipeIngredients = ({
  recipe,
  checkedIngredients,
  toggleIngredientCheck,
  ingredientsRef,
  isUserAdmin,
  loadingIngredientsDirections,
  handleRegenerateIngredientsDirections,
}: RecipeIngredientsProps) => {
  const { addItem, addItems, isInCart, openCart } = useCart();

  const handleAddUncheckedToCart = () => {
    const missing = recipe.ingredients.filter((_, index) => !checkedIngredients[index]);
    const listToAdd = missing.length > 0 ? missing : recipe.ingredients;
    if (listToAdd.length > 0) {
      addItems(
        listToAdd.map((ing) => ({
          name: ing,
          sourceRecipe: recipe.recipeTitle,
        }))
      );
    }
    openCart();
  };

  return (
    <div ref={ingredientsRef} className="mb-6 scroll-mt-44 relative group">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
        <h3 className="text-xl font-semibold">
          <span className="mr-2">📝</span>
          Ingredients
        </h3>
        <div className="flex items-center gap-2">
          {recipe.ingredients.length > 0 && (
            <button
              type="button"
              onClick={handleAddUncheckedToCart}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <FontAwesomeIcon icon={faCartShopping} className="text-[11px]" />
              <span>Order Unchecked on Blinkit / Zepto</span>
            </button>
          )}
          {isUserAdmin && handleRegenerateIngredientsDirections && (
          <button
            onClick={handleRegenerateIngredientsDirections}
            disabled={loadingIngredientsDirections}
            className="opacity-0 group-hover:opacity-100 bg-white text-amber-800 px-2 py-1 text-xs rounded-md shadow-sm hover:bg-amber-50 border border-amber-100 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center whitespace-nowrap"
          >
            {loadingIngredientsDirections ? (
              <div className="flex items-center">
                <LoadingSpinner className="mr-1 w-3 h-3" />
                <span>Regenerating...</span>
              </div>
            ) : (
              <>
                <span>🔄</span>
                <span className="ml-1">Regenerate ingredients & directions</span>
              </>
            )}
          </button>
        )}
        </div>
      </div>
      <ul className="list-none pl-6 space-y-2">
        {recipe.ingredients.map((ingredient, index) => {
          const inCart = isInCart(ingredient);
          return (
            <li
              key={index}
              className={`cursor-pointer flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-full px-3 py-2 transform transition-all duration-300 ease-in-out hover:scale-[1.01] hover:shadow-md ${
                checkedIngredients[index]
                  ? "bg-green-50 border-green-200 -translate-x-1"
                  : "hover:border-amber-300"
              }`}
              onClick={() => toggleIngredientCheck(index)}
            >
              <div className="flex items-center min-w-0">
                <FontAwesomeIcon
                  icon={checkedIngredients[index] ? faCheckCircle : faCircle}
                  className={`mr-3 transform transition-transform duration-300 ${
                    checkedIngredients[index]
                      ? "text-green-500 scale-110"
                      : "text-amber-600/70 hover:scale-105"
                  }`}
                />
                <span className={`transition-all duration-300 ${
                  checkedIngredients[index]
                    ? "line-through text-amber-700/60"
                    : "text-gray-900"
                }`}>
                  {ingredient}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (inCart) {
                    openCart();
                  } else {
                    addItem({ name: ingredient, sourceRecipe: recipe.recipeTitle });
                  }
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition-colors ${
                  inCart
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    : "bg-white hover:bg-amber-100 text-amber-950 border border-amber-300"
                }`}
              >
                <FontAwesomeIcon icon={inCart ? faCheck : faCartShopping} className="mr-1 text-[10px]" />
                {inCart ? "In Cart" : "+ Cart"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}; 