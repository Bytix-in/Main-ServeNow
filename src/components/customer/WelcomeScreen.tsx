"use client";

import { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, ChefHat, Utensils } from "lucide-react";

interface WelcomeScreenProps {
  restaurantName?: string;
  restaurantSlug: string;
  onGetStarted: () => void;
}

export default function WelcomeScreen({ 
  restaurantName = "Restaurant", 
  restaurantSlug,
  onGetStarted 
}: WelcomeScreenProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const constraintsRef = useRef<HTMLDivElement>(null);
  
  // Motion values for the swipe button
  const x = useMotionValue(0);
  const buttonWidth = 280;
  const sliderWidth = 56;
  const maxDrag = buttonWidth - sliderWidth - 8;
  
  // Transform values
  const opacity = useTransform(x, [0, maxDrag], [0.7, 1]);
  const scale = useTransform(x, [0, maxDrag], [1, 1.05]);
  const fillWidth = useTransform(x, [0, maxDrag], [0, buttonWidth]);
  const textOpacity = useTransform(x, [0, maxDrag * 0.3], [1, 0]);
  const successTextOpacity = useTransform(x, [maxDrag * 0.7, maxDrag], [0, 1]);

  const handleGetStarted = async () => {
    setIsLoading(true);
    setTimeout(() => {
      onGetStarted();
      setIsLoading(false);
    }, 800);
  };

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const dragDistance = info.offset.x;
    const threshold = maxDrag * 0.75;
    
    if (dragDistance >= threshold && !isCompleted) {
      setIsCompleted(true);
      x.set(maxDrag);
      setTimeout(() => {
        handleGetStarted();
      }, 400);
    } else {
      x.set(0);
    }
  };

  return (
    <div className="h-screen bg-green-50 flex flex-col items-center justify-between px-6 py-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        {/* Floating Food Icons */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-green-200/30"
            initial={{ 
              x: Math.random() * window.innerWidth, 
              y: Math.random() * window.innerHeight,
              rotate: 0 
            }}
            animate={{ 
              y: [0, -20, 0],
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2
            }}
            style={{
              left: `${10 + (i * 12)}%`,
              top: `${15 + (i * 8)}%`
            }}
          >
            {['🍕', '🍔', '🍜', '🥗', '🍰', '🥤', '🍣', '🌮'][i]}
          </motion.div>
        ))}
        
        {/* Gradient Orbs */}
        <motion.div 
          className="absolute top-20 right-10 w-32 h-32 bg-green-300/20 rounded-full blur-xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div 
          className="absolute bottom-32 left-8 w-24 h-24 bg-green-400/20 rounded-full blur-xl"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        />
      </div>
      {/* Top Section - ServeNow Branding */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full flex justify-center"
      >
        <div className="flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg border border-green-200">
          <motion.div
            className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="w-3 h-3 text-white" />
          </motion.div>
          <span className="text-green-600 font-semibold text-sm">Powered by ServeNow</span>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm mx-auto flex-1 justify-center">
        
        {/* Modern Food Illustration */}
        <motion.div
          initial={{ scale: 0, rotate: -5 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ 
            duration: 1,
            type: "spring",
            stiffness: 120,
            damping: 12
          }}
          className="mb-8"
        >
          <div className="relative">
            {/* Glow Effect */}
            <div className="absolute inset-0 bg-green-400/30 rounded-full blur-2xl scale-110"></div>
            
            {/* Main Plate */}
            <motion.div 
              className="relative w-56 h-56 bg-gradient-to-br from-white to-gray-50 rounded-full shadow-2xl border-8 border-white"
              animate={{ 
                boxShadow: [
                  "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                  "0 25px 50px -12px rgba(251, 146, 60, 0.3)",
                  "0 25px 50px -12px rgba(0, 0, 0, 0.25)"
                ]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              {/* Food Items */}
              <div className="absolute inset-4 rounded-full overflow-hidden">
                {/* Main Dish */}
                <motion.div 
                  className="absolute top-1/2 left-1/2 w-32 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full transform -translate-x-1/2 -translate-y-1/2"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                
                {/* Garnish Elements */}
                <div className="absolute top-8 left-12 w-6 h-6 bg-green-400 rounded-full"></div>
                <div className="absolute top-12 right-10 w-4 h-4 bg-yellow-400 rounded-full"></div>
                <div className="absolute bottom-10 left-16 w-5 h-5 bg-red-400 rounded-full"></div>
                <div className="absolute bottom-12 right-14 w-3 h-3 bg-green-500 rounded-full"></div>
                
                {/* Steam Effect */}
                {[...Array(3)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute top-4 left-1/2 w-1 h-8 bg-gradient-to-t from-gray-300/60 to-transparent rounded-full"
                    style={{ left: `${45 + i * 5}%` }}
                    animate={{ 
                      y: [-10, -30, -10],
                      opacity: [0.6, 0, 0.6]
                    }}
                    transition={{ 
                      duration: 2,
                      repeat: Infinity,
                      delay: i * 0.3
                    }}
                  />
                ))}
              </div>
              
              {/* Cutlery */}
              <motion.div 
                className="absolute -right-6 top-1/2 transform -translate-y-1/2"
                animate={{ rotate: [0, 5, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <Utensils className="w-8 h-8 text-green-500" />
              </motion.div>
              
              <motion.div 
                className="absolute -left-6 top-1/2 transform -translate-y-1/2"
                animate={{ rotate: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: 1.5 }}
              >
                <ChefHat className="w-8 h-8 text-green-500" />
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Restaurant Name */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="mb-4"
        >
          <h2 className="text-2xl font-bold text-green-600 mb-2">{restaurantName}</h2>
        </motion.div>

        {/* Welcome Text */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2 leading-tight">
            Ready to explore
          </h1>
          <h1 className="text-3xl font-bold text-green-600 leading-tight">
            delicious flavors?
          </h1>
          <p className="text-gray-600 mt-3 text-lg">Your culinary journey starts here</p>
        </motion.div>
      </div>

      {/* Bottom Section - Swipe Button */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.6 }}
        className="relative z-10 flex-shrink-0 flex flex-col items-center"
      >
        {/* Slide to Start Button */}
        <div className="flex justify-center w-full">
          <div 
            ref={constraintsRef}
            className="relative w-[280px] h-[64px] mx-auto overflow-hidden rounded-2xl"
          >
            {/* Button Background */}
            <div className="absolute inset-0 bg-green-600 rounded-2xl shadow-xl" />
            
            {/* Progressive Fill Background */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl"
              style={{
                width: fillWidth,
                transformOrigin: "left center"
              }}
            />
            
            {/* Text */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.span 
                className="text-white font-bold text-lg select-none"
                style={{ opacity: textOpacity }}
              >
                {isLoading ? "Opening Menu..." : "Swipe to Start"}
              </motion.span>
            </div>
            
            {/* Success Text */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              style={{ opacity: successTextOpacity }}
            >
              <span className="text-white font-bold text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Let's Go!
              </span>
            </motion.div>
            
            {/* Shimmer Effect */}
            <motion.div
              className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl"
            >
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                animate={{ x: [-100, 350] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "linear",
                }}
                style={{ width: "120px" }}
              />
            </motion.div>
            
            {/* Draggable Slider */}
            <motion.div
              className="absolute left-2 top-2 w-[56px] h-[56px] bg-white rounded-xl shadow-lg cursor-grab active:cursor-grabbing flex items-center justify-center z-10"
              style={{ x, scale }}
              drag="x"
              dragConstraints={{ left: 0, right: maxDrag }}
              dragElastic={0.1}
              onDragEnd={handleDragEnd}
              whileHover={{ scale: 1.05 }}
              whileDrag={{ scale: 1.1 }}
              animate={{
                x: isCompleted ? maxDrag : undefined,
              }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              {isLoading ? (
                <motion.div
                  className="w-6 h-6 border-3 border-green-500 border-t-transparent rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
              ) : isCompleted ? (
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200 }}
                >
                  <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </motion.div>
              ) : (
                <ArrowRight className="w-6 h-6 text-green-500" />
              )}
            </motion.div>
          </div>
        </div>
        
        {/* Instruction Text */}
        <motion.p
          className="text-gray-600 text-sm text-center mt-4 flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: isCompleted ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.span
            animate={{ x: [0, 5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            👆
          </motion.span>
          Slide to explore our menu
        </motion.p>
      </motion.div>
    </div>
  );
}