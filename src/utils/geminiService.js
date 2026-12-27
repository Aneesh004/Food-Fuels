// Food Recommendations Service (calls server-side Vercel function)
export const generateFoodRecommendations = async (searchedFood, nutritionalData) => {
    try {
        console.log('Starting recommendation generation for:', searchedFood);

        const response = await fetch('/api/recommendations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                searchedFood,
                nutritionalData
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Recommendations API error ${response.status}: ${errorData}`);
        }

        const data = await response.json();
        const recommendations = Array.isArray(data.recommendations) ? data.recommendations : [];
        if (recommendations.length === 0) {
            throw new Error('Empty recommendations returned');
        }

        console.log('Parsed recommendations:', recommendations);
        return recommendations;

    } catch (error) {
        console.error('Error generating recommendations:', error);
        const fallbackRecommendations = getFallbackRecommendations(searchedFood, nutritionalData);
        console.log('Using fallback recommendations:', fallbackRecommendations);
        return fallbackRecommendations;
    }
};

const getFallbackRecommendations = (searchedFood, nutritionalData) => {
    const isHighCalorie = nutritionalData.calories > 300;
    const isHighFat = nutritionalData.fat_total_g > 15;
    const isHighSugar = nutritionalData.sugar_g > 20;
    const isLowProtein = nutritionalData.protein_g < 10;

    let recommendations = [];

    if (isHighCalorie || isHighFat) {
        recommendations.push(
            { name: 'Greek Yogurt with Berries', calories: 120, protein: 15, carbs: 12, fat: 2, description: 'High protein, low calorie alternative', healthTip: 'Great as a post-workout snack to aid muscle recovery.' },
            { name: 'Grilled Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, description: 'Lean protein option', healthTip: 'Pair with vegetables for a balanced, filling meal.' }
        );
    }

    if (isHighSugar) {
        recommendations.push(
            { name: 'Fresh Fruit Salad', calories: 80, protein: 1, carbs: 20, fat: 0, description: 'Natural sweetness without added sugar', healthTip: 'Eat before 4 PM for best sugar metabolism.' },
            { name: 'Nuts and Seeds Mix', calories: 160, protein: 6, carbs: 8, fat: 14, description: 'Healthy fats and protein', healthTip: 'A small handful (30g) is the ideal portion size.' }
        );
    }

    if (isLowProtein) {
        recommendations.push(
            { name: 'Paneer (Cottage Cheese)', calories: 265, protein: 18, carbs: 1, fat: 20, description: 'High protein vegetarian option', healthTip: 'Opt for low-fat paneer to reduce saturated fat intake.' },
            { name: 'Boiled Eggs', calories: 155, protein: 13, carbs: 1, fat: 11, description: 'Complete protein source', healthTip: 'Two eggs a day provide essential amino acids and vitamin D.' }
        );
    }

    const generalHealthy = [
        { name: 'Mixed Green Salad', calories: 50, protein: 3, carbs: 8, fat: 1, description: 'Low calorie, high fiber option', healthTip: 'Add a squeeze of lemon for better iron absorption.' },
        { name: 'Sprouts (Moong)', calories: 30, protein: 3, carbs: 4, fat: 0.2, description: 'Nutrient-dense Indian superfood', healthTip: 'Sprouting increases nutrient bioavailability by up to 30%.' },
        { name: 'Banana', calories: 89, protein: 1, carbs: 23, fat: 0.3, description: 'Natural energy booster', healthTip: 'Best eaten 30 minutes before a workout for quick energy.' },
        { name: 'Roasted Chickpeas', calories: 120, protein: 7, carbs: 20, fat: 3, description: 'Crunchy high-fiber snack', healthTip: 'Season with chaat masala for a tasty low-calorie snack.' },
        { name: 'Curd (Dahi)', calories: 60, protein: 3, carbs: 5, fat: 3, description: 'Probiotic-rich dairy option', healthTip: 'Eat with meals to improve digestion and gut health.' },
        { name: 'Sweet Potato', calories: 86, protein: 2, carbs: 20, fat: 0.1, description: 'Complex carb with low glycemic index', healthTip: 'Bake or boil instead of frying to retain nutrients.' }
    ];

    while (recommendations.length < 6) {
        const nextItem = generalHealthy.find(item => !recommendations.some(r => r.name === item.name));
        if (nextItem) {
            recommendations.push(nextItem);
        } else {
            break; 
        }
    }

    return recommendations.slice(0, 6);
};