/** Small original fixtures. Never copies a private local backend database or scraped corpus. */
export const developer = { uid: 'local-developer', displayName: 'Local Developer', email: 'developer@localhost', username: 'local-developer', plan: 'pro', bio: 'Cooking delicious authentic Indian food with Dadi.' };
export const sampleRecipes = [
  {
    id: 'local-paneer-butter-masala',
    recipeTitle: 'Paneer Butter Masala',
    cuisineType: 'Indian',
    cookingTime: '30 min',
    cookingDifficulty: 'Easy',
    diet: ['Vegetarian'],
    recipeSummary: 'Rich and creamy cottage cheese cubes simmered in a fragrant tomato-cashew butter gravy.',
    ingredients: [
      '250 g paneer (cottage cheese), cut into cubes',
      '4 medium tomatoes, pureed',
      '1 large onion, finely chopped',
      '10-12 cashew nuts, soaked and ground into smooth paste',
      '2 tbsp butter',
      '1 tbsp ghee or oil',
      '1 tsp ginger-garlic paste',
      '1 tsp Kashmiri red chili powder',
      '1/2 tsp turmeric powder',
      '1 tsp coriander powder',
      '1/2 tsp garam masala',
      '1 tsp crushed kasuri methi (dried fenugreek leaves)',
      '2 tbsp fresh cream',
      'Salt to taste'
    ],
    directions: [
      'Heat butter and ghee in a pan; add finely chopped onions and sauté until golden brown.',
      'Add ginger-garlic paste and sauté for 1 minute until fragrant.',
      'Add the tomato puree, chili powder, turmeric, coriander powder, and salt. Cook until oil separates.',
      'Stir in the cashew paste and 1/2 cup warm water. Simmer on low heat for 5 minutes until creamy.',
      'Gently fold in paneer cubes, crushed kasuri methi, and garam masala. Simmer for 3-4 minutes.',
      'Swirl in fresh cream and serve hot with naan, roti, or jeera rice.'
    ]
  },
  {
    id: 'local-dal-tadka',
    recipeTitle: 'Homestyle Dal Tadka',
    cuisineType: 'Indian',
    cookingTime: '30 min',
    cookingDifficulty: 'Easy',
    diet: ['Vegetarian'],
    recipeSummary: 'Yellow lentils cooked to perfection, finished with an aromatic tempering of cumin, garlic, and desi ghee.',
    ingredients: [
      '1 cup toor dal (split pigeon peas), rinsed',
      '1/4 cup yellow moong dal, rinsed',
      '3 cups water',
      '1 medium onion, chopped',
      '2 tomatoes, chopped',
      '2 tbsp desi ghee',
      '1 tsp cumin seeds (jeera)',
      '1/4 tsp hing (asafoetida)',
      '4-5 cloves garlic, finely sliced',
      '1 inch ginger, minced',
      '2 green chilies, slit',
      '1/2 tsp turmeric powder',
      '1 tsp Kashmiri red chili powder',
      'Fresh coriander leaves for garnish',
      'Salt to taste'
    ],
    directions: [
      'Pressure cook toor dal and moong dal with water, turmeric, and 1 tsp salt until soft (3-4 whistles). Whisk lightly.',
      'In a pan, melt 1 tbsp ghee and sauté onions until translucent. Add ginger, garlic, and green chilies.',
      'Add tomatoes and red chili powder; cook until tomatoes turn soft and mushy.',
      'Pour cooked dal into the pan, mix well, adjust water for desired consistency, and simmer for 5 minutes.',
      'For the aromatic tadka: heat remaining 1 tbsp ghee in a small pan, crackle cumin seeds, add sliced garlic, hing, and a pinch of chili powder.',
      'Pour sizzling tadka over the dal, garnish with chopped coriander, and serve with hot basmati rice.'
    ]
  },
  {
    id: 'local-aloo-gobi-matar',
    recipeTitle: 'Aloo Gobi Matar',
    cuisineType: 'Indian',
    cookingTime: '25 min',
    cookingDifficulty: 'Easy',
    diet: ['Vegetarian'],
    recipeSummary: 'Classic North Indian dry sabzi made with tender potatoes, cauliflower florets, and sweet green peas.',
    ingredients: [
      '1 medium cauliflower, cut into medium florets',
      '2 medium potatoes, peeled and cubed',
      '1/2 cup green peas (fresh or frozen)',
      '2 tbsp mustard oil or ghee',
      '1 tsp cumin seeds',
      '1/2 tsp turmeric powder',
      '1 tsp coriander powder',
      '1/2 tsp garam masala',
      '1/2 tsp amchur (dry mango powder)',
      '1 inch ginger, julienned',
      '2 green chilies, chopped',
      'Fresh cilantro, finely chopped',
      'Salt to taste'
    ],
    directions: [
      'Heat mustard oil in a heavy-bottomed kadai until hot. Add cumin seeds and let them splutter.',
      'Add ginger and green chilies, sautéing for 30 seconds.',
      'Add potatoes and cauliflower florets with turmeric and salt. Mix thoroughly to coat.',
      'Cover with lid and cook on low heat for 12-15 minutes, stirring occasionally until potatoes are nearly tender.',
      'Add green peas, coriander powder, amchur, and garam masala. Cook uncovered for 5 minutes.',
      'Garnish generously with fresh cilantro and serve with hot phulkas or parathas.'
    ]
  }
];
export const fixtures = [
  { path: `users/${developer.uid}`, data: developer },
  { path: `admins/${developer.uid}`, data: { active: true, userId: developer.uid, addedBy: 'local-setup' } },
  { path: `spoonPoints/${developer.uid}`, data: { totalPoints: 100, transactions: [] } },
  ...sampleRecipes.map(({ id, ...recipe }) => ({ path: `recipes/${id}`, data: { ...recipe, directionsCount: recipe.directions.length, userId: developer.uid, username: developer.username, createdAt: { __localTimestamp: Date.UTC(2026, 0, 1) }, likes: [], saves: [], likeCount: 0, saveCount: 0, isPublic: true } })),
];
