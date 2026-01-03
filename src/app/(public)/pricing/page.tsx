'use client'

import { motion } from 'framer-motion'
import { Phone, Mail, Star, Check, Zap, Shield, BarChart3, CreditCard } from 'lucide-react'
import Link from 'next/link'

export default function PricingPage() {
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
            className="text-center mb-16 max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-6 border border-blue-100">
              <Star className="w-4 h-4 mr-2 text-blue-600" />
              Simple & Transparent Pricing
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 mb-6 leading-tight tracking-tight">
              Pricing Plan
            </h1>

            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
              One simple price for complete business management. No hidden fees, no surprises. Everything you need to run your restaurant.
            </p>

            <div className="relative group cursor-pointer mb-12 max-w-2xl mx-auto">
              {/* Blurred Price Structure */}
              <div className="filter blur-xl select-none opacity-60 group-hover:opacity-40 transition-all duration-300">
                <div className="text-5xl lg:text-7xl font-bold text-slate-900 leading-tight tracking-tight">
                  ₹5,999
                  <span className="text-2xl text-slate-500 ml-2 font-medium">/ year</span>
                </div>
              </div>

              {/* Hover Text */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full">
                <Link href="/contact" className="text-xl md:text-3xl font-bold text-blue-600 text-center hover:scale-105 transition-transform">
                  Wanna know about pricing ? <br /> Lets connect !
                </Link>
              </div>
            </div>

            <div className="text-lg text-slate-400 mb-12">
              Have questions? <Link href="/contact" className="text-blue-600 hover:underline">Contact us</Link>.
            </div>
          </motion.div>

          {/* Features Overview Cards */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-5xl mx-auto mb-20"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 text-center hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-blue-100">
                  <Zap className="w-7 h-7 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">All Features</h3>
                <p className="text-sm text-slate-500">Complete platform access without restrictions.</p>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 text-center hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-green-100">
                  <Shield className="w-7 h-7 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">24/7 Support</h3>
                <p className="text-sm text-slate-500">Dedicated team always here to help you.</p>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 text-center hover:-translate-y-1 transition-all duration-300">
                <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-purple-100">
                  <BarChart3 className="w-7 h-7 text-purple-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Analytics</h3>
                <p className="text-sm text-slate-500">Data-driven insights to grow your business.</p>
              </div>
            </div>
          </motion.div>

          {/* Value Proposition List */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-slate-900 text-white p-10 md:p-14 rounded-[2.5rem] shadow-2xl overflow-hidden relative max-w-5xl mx-auto mb-20"
          >
            {/* Decorative blurs within the card */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -z-10" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl -z-10" />

            <div className="text-center mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold mb-4">Everything included in one plan.</h2>
              <p className="text-slate-400">We don't believe in upselling. You get the full power of ServeNow.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
              {[
                "Complete business management system",
                "Inventory & order management",
                "Payment processing integration",
                "Staff & role management",
                "Real-time analytics & reporting",
                "Multi-location support",
                "Mobile app for owners & waiters",
                "Free setup & training included"
              ].map((item, i) => (
                <div key={i} className="flex items-center text-slate-200">
                  <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center mr-4 flex-shrink-0">
                    <Check className="w-3.5 h-3.5 text-green-400" />
                  </div>
                  <span className="text-lg">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* CTA Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="text-center"
          >
            <h3 className="text-2xl font-bold text-slate-900 mb-8">Ready to get started?</h3>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="tel:+918260542544"
                className="inline-flex items-center justify-center bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all duration-300 hover:-translate-y-1"
              >
                <Phone className="w-5 h-5 mr-2" />
                Call: +91 82605 42544
              </a>
              <a
                href="mailto:servenowofficial@gmail.com"
                className="inline-flex items-center justify-center bg-white text-slate-900 px-8 py-4 rounded-xl font-bold text-lg border-2 border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all duration-300 hover:-translate-y-1"
              >
                <Mail className="w-5 h-5 mr-2" />
                Email Us
              </a>
            </div>
          </motion.div>

        </section>
      </div>
    </div>
  )
}