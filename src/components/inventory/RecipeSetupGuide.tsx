'use client'

import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ArrowRight, BookOpen, ChefHat } from 'lucide-react'

interface RecipeSetupGuideProps {
  restaurantId: string
  onClose: () => void
}

export default function RecipeSetupGuide({ restaurantId, onClose }: RecipeSetupGuideProps) {
  const [currentStep, setCurrentStep] = useState(0)

  const steps = [
    {
      title: "Add Inventory Items",
      description: "First, add the ingredients you use in your dishes",
      icon: "📦",
      action: "Go to Items tab and add ingredients like 'Tomatoes', 'Onions', 'Rice', etc.",
      details: [
        "Click 'Add Item' in the Items tab",
        "Enter ingredient name, category, and unit",
        "Set initial quantity and minimum threshold",
        "Add unit price for cost tracking"
      ]
    },
    {
      title: "Create Menu Items",
      description: "Make sure your dishes are added to the menu",
      icon: "🍽️",
      action: "Go to Menu Management and add your dishes",
      details: [
        "Add dishes like 'Chicken Curry', 'Biryani', 'Salad'",
        "Set prices and descriptions",
        "Note down the dish IDs (you'll need them for recipes)"
      ]
    },
    {
      title: "Set Up Recipes",
      description: "Link each dish to its ingredients with quantities",
      icon: "👨‍🍳",
      action: "Go to Recipes tab and create recipe mappings",
      details: [
        "Select a dish from the dropdown",
        "Add each ingredient with required quantity",
        "Example: Chicken Curry needs 200g chicken, 100g onions, 50g tomatoes",
        "Save the recipe for each dish"
      ]
    },
    {
      title: "Test Inventory Deduction",
      description: "Place a test order to verify everything works",
      icon: "🧪",
      action: "Place an order and check if inventory decreases",
      details: [
        "Place a test order with the dishes you created recipes for",
        "Check the inventory page - quantities should decrease",
        "Check stock logs to see deduction history",
        "If not working, use the debug tool"
      ]
    }
  ]

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      onClose()
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Recipe Setup Guide</h2>
                <p className="text-sm text-gray-600">Set up inventory deduction for your orders</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
            >
              ×
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Step {currentStep + 1} of {steps.length}</span>
              <span className="text-sm text-gray-500">{Math.round(((currentStep + 1) / steps.length) * 100)}% Complete</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Current Step Content */}
          <div className="mb-6">
            <div className="flex items-start gap-4">
              <div className="text-4xl">{steps[currentStep].icon}</div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {steps[currentStep].title}
                </h3>
                <p className="text-gray-600 mb-4">
                  {steps[currentStep].description}
                </p>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-2">
                    <ArrowRight className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <p className="text-blue-800 font-medium">
                      {steps[currentStep].action}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium text-gray-900">Detailed Steps:</h4>
                  <ul className="space-y-1">
                    {steps[currentStep].details.map((detail, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Important Notes */}
          {currentStep === 2 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-yellow-800 mb-1">Important:</h4>
                  <p className="text-sm text-yellow-700">
                    Without recipes, inventory will NOT be deducted when orders are placed. 
                    This is the most common reason why inventory doesn't update automatically.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Debug Tool Link */}
          {currentStep === 3 && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-2">
                <BookOpen className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-800 mb-1">Need Help?</h4>
                  <p className="text-sm text-gray-600 mb-2">
                    If inventory deduction still doesn't work after following these steps, use our debug tool:
                  </p>
                  <a
                    href={`/api/debug-inventory-deduction?restaurant_id=${restaurantId}`}
                    target="_blank"
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    Open Debug Tool →
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrev}
              disabled={currentStep === 0}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            
            <div className="flex items-center gap-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full ${
                    index === currentStep ? 'bg-orange-500' : 
                    index < currentStep ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
            >
              {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

