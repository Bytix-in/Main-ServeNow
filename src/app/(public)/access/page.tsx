'use client'

import { motion } from 'framer-motion'
import { Key, Users, Settings, Lock, CheckCircle, UserCheck, Shield, ChevronRight } from 'lucide-react'
import Link from 'next/link'

export default function AccessPage() {
  const accessLevels = [
    {
      icon: Settings,
      title: 'Restaurant Access',
      description: 'Complete restaurant management access for restaurant owners and operators',
      features: [
        'Full restaurant dashboard',
        'Menu and inventory management',
        'Order and payment tracking',
        'Table management',
        'Analytics and reporting'
      ],
      link: '/auth/restaurant-login',
      color: 'blue'
    },
    {
      icon: UserCheck,
      title: 'Waiter Access',
      description: 'Mobile-optimized portal for waiters to manage orders and payments',
      features: [
        'Browse menu and take orders',
        'Manage customer orders',
        'Process payments',
        'View order history',
        'Track daily statistics'
      ],
      link: '/waiter/login',
      color: 'green'
    }
  ]

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 pb-20">

      {/* Background Gradients */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-50/50 rounded-full blur-3xl -z-10 opacity-60" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-slate-50/50 rounded-full blur-3xl -z-10 opacity-60" />

      <div className="relative z-10 pt-20">
        {/* Hero Section */}
        <section className="container mx-auto px-6 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-20 max-w-4xl mx-auto"
          >
            {/* Badge */}
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-8 border border-blue-100">
              <Key className="w-4 h-4 mr-2 text-blue-600" />
              Secure Access Portal
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 mb-8 leading-tight tracking-tight">
              Access Your Dashboard
            </h1>

            <p className="text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
              Choose your access level to get started with ServeNow. Each role is designed with specific permissions to match your responsibilities.
            </p>
          </motion.div>

          {/* Access Level Cards */}
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
              {accessLevels.map((level, index) => (
                <motion.div
                  key={level.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 * index }}
                  className="bg-white p-8 lg:p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 hover:shadow-2xl hover:border-blue-100 hover:-translate-y-1 transition-all duration-300 group flex flex-col h-full relative overflow-hidden"
                >
                  <div className={`absolute top-0 right-0 w-64 h-64 ${level.color === 'blue' ? 'bg-blue-50' : 'bg-green-50'} rounded-full blur-3xl -z-10 -mr-32 -mt-32 opacity-50 transition-opacity group-hover:opacity-100`} />

                  <div className={`w-16 h-16 ${level.color === 'blue' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-green-50 text-green-600 border-green-100'} rounded-2xl flex items-center justify-center mb-8 border transition-colors`}>
                    <level.icon className="w-8 h-8" />
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 mb-4">{level.title}</h3>
                  <p className="text-slate-500 mb-8 leading-relaxed">{level.description}</p>

                  <ul className="space-y-4 mb-10 flex-grow">
                    {level.features.map((feature) => (
                      <li key={feature} className="flex items-start text-slate-600">
                        <div className={`w-5 h-5 rounded-full ${level.color === 'blue' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'} flex items-center justify-center mr-3 flex-shrink-0 mt-0.5`}>
                          <CheckCircle className="w-3 h-3" />
                        </div>
                        <span className="text-sm font-medium">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href={level.link}
                    className={`w-full ${level.color === 'blue' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30' : 'bg-green-600 hover:bg-green-700 shadow-green-500/30'} text-white px-6 py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 flex items-center justify-center group/btn`}
                  >
                    Access Dashboard
                    <ChevronRight className="w-5 h-5 ml-2 group-hover/btn:translate-x-1 transition-transform" />
                  </a>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Security Notice */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-slate-50 rounded-[2.5rem] p-10 lg:p-14 border border-slate-100 text-center max-w-5xl mx-auto relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-full bg-[url('/noise.png')] opacity-[0.03] pointer-events-none" />

            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 border border-slate-200 shadow-sm">
              <Shield className="w-8 h-8 text-slate-900" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900 mb-6">Enterprise-Grade Security</h2>
            <p className="text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed">
              All access levels are protected with bank-level security including two-factor authentication, role-based permissions, and comprehensive audit logging.
            </p>

            {/* Security Features */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <Lock className="w-6 h-6 text-blue-600 mx-auto mb-4" />
                <h3 className="text-slate-900 font-bold mb-2">2FA Protection</h3>
                <p className="text-slate-500 text-sm">Multi-factor authentication enabled</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <Users className="w-6 h-6 text-purple-600 mx-auto mb-4" />
                <h3 className="text-slate-900 font-bold mb-2">Role-Based Access</h3>
                <p className="text-slate-500 text-sm">Strict granular permissions</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-4" />
                <h3 className="text-slate-900 font-bold mb-2">Audit Logging</h3>
                <p className="text-slate-500 text-sm">Complete activity tracking</p>
              </div>
            </div>
          </motion.div>

        </section>
      </div>
    </div>
  )
}