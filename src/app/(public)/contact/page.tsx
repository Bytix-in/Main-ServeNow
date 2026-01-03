'use client'

import { motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { MapPin, Phone, Mail, Clock, Users, Headphones, MessageCircle, CheckCircle, Menu, QrCode, BarChart3, Shield } from 'lucide-react'

export default function ContactPage() {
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
            {/* Badge */}
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-6 border border-blue-100">
              <MessageCircle className="w-4 h-4 mr-2 text-blue-600" />
              Get in Touch
            </div>

            <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 mb-6 leading-tight tracking-tight">
              Contact Our Team
            </h1>

            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8 leading-relaxed">
              Ready to transform your restaurant operations? Our experts are here to help you get started with ServeNow's comprehensive restaurant management system.
            </p>
          </motion.div>
        </section>

        {/* Contact Sales Team Section */}
        <section className="py-20 bg-slate-50 border-y border-slate-100">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-center mb-16"
            >
              <h2 className="text-3xl font-bold text-slate-900 mb-6">Contact Our Sales Team</h2>
              <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                Ready to see how ServeNow can transform your restaurant? Our sales experts will provide a personalized demo and help you choose the right solution.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12 max-w-6xl mx-auto">
              {[
                {
                  icon: <Users className="w-8 h-8 text-blue-600" />,
                  title: "Schedule a Demo",
                  desc: "Get a personalized walkthrough of our restaurant management system",
                  action: "Book Demo",
                  bg: "bg-blue-50",
                  border: "border-blue-100"
                },
                {
                  icon: <Phone className="w-8 h-8 text-green-600" />,
                  title: "Call Sales",
                  desc: "Speak directly with our sales team for immediate assistance",
                  action: "+91 82605 42544",
                  link: "tel:+918260542544",
                  bg: "bg-green-50",
                  border: "border-green-100"
                },
                {
                  icon: <Mail className="w-8 h-8 text-purple-600" />,
                  title: "Email Sales",
                  desc: "Send us your requirements and we'll get back to you within 24 hours",
                  action: "Send Email",
                  link: "mailto:servenowofficial@gmail.com",
                  bg: "bg-purple-50",
                  border: "border-purple-100"
                }
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 + (i * 0.1) }}
                  className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-center group"
                >
                  <div className={`w-16 h-16 ${item.bg} rounded-2xl flex items-center justify-center mx-auto mb-6 border ${item.border}`}>
                    {item.icon}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-4">{item.title}</h3>
                  <p className="text-slate-500 mb-8 min-h-[48px]">
                    {item.desc}
                  </p>
                  {item.link ? (
                    <a
                      href={item.link}
                      className="w-full inline-block bg-white text-slate-900 px-6 py-3 rounded-xl font-bold border-2 border-slate-100 hover:border-slate-300 hover:bg-slate-50 transition-all duration-300"
                    >
                      {item.action}
                    </a>
                  ) : (
                    <button className="w-full bg-white text-slate-900 px-6 py-3 rounded-xl font-bold border-2 border-slate-100 hover:border-slate-300 hover:bg-slate-50 transition-all duration-300">
                      {item.action}
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Main Contact Section */}
        <section className="py-20">
          <div className="container mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 max-w-6xl mx-auto">
              {/* Contact Form */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-xl border border-slate-100"
              >
                <h2 className="text-3xl font-bold text-slate-900 mb-8">Send us a message</h2>
                <form className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-bold text-slate-700 ml-1">
                        Full Name
                      </label>
                      <Input id="name" placeholder="Your name" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors h-12 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="email" className="text-sm font-bold text-slate-700 ml-1">
                        Email Address
                      </label>
                      <Input id="email" type="email" placeholder="your.email@example.com" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors h-12 rounded-xl" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="phone" className="text-sm font-bold text-slate-700 ml-1">
                      Phone Number
                    </label>
                    <Input id="phone" placeholder="+91 98765 43210" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors h-12 rounded-xl" />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="subject" className="text-sm font-bold text-slate-700 ml-1">
                      Subject
                    </label>
                    <Input id="subject" placeholder="How can we help you?" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors h-12 rounded-xl" />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="message" className="text-sm font-bold text-slate-700 ml-1">
                      Message
                    </label>
                    <Textarea
                      id="message"
                      placeholder="Tell us about your restaurant and how we can help..."
                      rows={5}
                      className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white transition-colors p-4 rounded-xl resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all duration-300 hover:-translate-y-1"
                  >
                    Send Message
                  </button>
                </form>
              </motion.div>

              {/* Contact Information */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="space-y-8 lg:pt-10"
              >
                <div className="bg-orange-50 p-8 rounded-3xl border border-orange-100">
                  <h2 className="text-2xl font-bold text-slate-900 mb-6">Contact Information</h2>
                  <div className="space-y-8">
                    <div className="flex items-start">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mr-4 shadow-sm text-red-500">
                        <MapPin className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">Office Address</h3>
                        <p className="text-slate-600 leading-relaxed">
                          Sijua, Bhubaneswar<br />
                          Odisha 751019<br />
                          India
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mr-4 shadow-sm text-green-600">
                        <Phone className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">Phone Numbers</h3>
                        <div className="text-slate-600 space-y-1">
                          <p>Customer Support: <span className="font-medium text-slate-900">+91 85217 36139</span></p>
                          <p>Sales Inquiries: <span className="font-medium text-slate-900">+91 82605 42544</span></p>
                          <p>Technical Support: <span className="font-medium text-slate-900">+91 96924 02032</span></p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mr-4 shadow-sm text-blue-600">
                        <Mail className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">Email Addresses</h3>
                        <div className="text-slate-600 space-y-1">
                          <p>General: <a href="mailto:servenowofficial@gmail.com" className="text-blue-600 hover:underline">servenowofficial@gmail.com</a></p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mr-4 shadow-sm text-yellow-500">
                        <Clock className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">Business Hours</h3>
                        <p className="text-slate-600">
                          Monday - Friday: 9:00 AM - 6:00 PM IST<br />
                          Saturday: 10:00 AM - 2:00 PM IST<br />
                          Sunday: <span className="text-red-500 font-medium">Closed</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-8 rounded-3xl relative overflow-hidden">
                  {/* Decorative blurs */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/30 rounded-full blur-2xl -z-10" />
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/30 rounded-full blur-2xl -z-10" />

                  <h3 className="text-xl font-bold mb-4">Need urgent help?</h3>
                  <p className="text-slate-300 mb-6">Our support team is available 24/7 for critical issues.</p>
                  <a href="tel:+918521736139" className="inline-flex items-center text-white font-bold hover:text-blue-300 transition-colors">
                    <Phone className="w-4 h-4 mr-2" />
                    Call Emergency Support
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* System Features Section */}
        <section className="py-20 bg-slate-50 border-y border-slate-100">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl font-bold text-slate-900 mb-6">What's Included in ServeNow</h2>
              <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                Our comprehensive restaurant management system includes all the features you need to run your restaurant efficiently.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <Menu className="w-6 h-6 text-blue-600" />, title: "Menu Management", desc: "Digital menu creation and real-time updates", bg: "bg-blue-50", border: "border-blue-100" },
                { icon: <QrCode className="w-6 h-6 text-green-600" />, title: "QR Code Ordering", desc: "Contactless ordering system for customers", bg: "bg-green-50", border: "border-green-100" },
                { icon: <BarChart3 className="w-6 h-6 text-purple-600" />, title: "Analytics Dashboard", desc: "Real-time insights and reporting", bg: "bg-purple-50", border: "border-purple-100" },
                { icon: <Shield className="w-6 h-6 text-red-600" />, title: "Secure Access", desc: "Role-based user management system", bg: "bg-red-50", border: "border-red-100" }
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.5 + (i * 0.1) }}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 text-center"
                >
                  <div className={`w-12 h-12 ${item.bg} rounded-xl flex items-center justify-center mx-auto mb-4 border ${item.border}`}>
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-slate-500 text-sm">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Support Section */}
        <section className="py-20">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="bg-slate-900 text-white p-12 rounded-[2.5rem] shadow-2xl overflow-hidden relative max-w-5xl mx-auto text-center"
            >
              {/* Decorative blurs */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -z-10" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500/20 rounded-full blur-3xl -z-10" />

              <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-6 border border-white/20">
                <Headphones className="w-8 h-8 text-orange-400" />
              </div>

              <h2 className="text-3xl md:text-4xl font-bold mb-6">24/7 Support Available</h2>
              <p className="text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed text-lg">
                Our dedicated support team is here to help you succeed. Get assistance with setup, training, and ongoing support whenever you need it.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 text-left">
                {[
                  { icon: <CheckCircle className="w-6 h-6 text-green-400" />, title: "Quick Response", desc: "24-hour response guarantee" },
                  { icon: <Users className="w-6 h-6 text-blue-400" />, title: "Expert Team", desc: "Restaurant industry specialists" },
                  { icon: <Phone className="w-6 h-6 text-purple-400" />, title: "Multiple Channels", desc: "Phone, email, and chat support" }
                ].map((feature, i) => (
                  <div key={i} className="bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
                    <div className="mb-4">{feature.icon}</div>
                    <h3 className="text-white font-bold mb-2">{feature.title}</h3>
                    <p className="text-slate-400 text-sm">{feature.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="tel:+918521736139"
                  className="bg-white text-slate-900 px-8 py-4 rounded-xl font-bold text-lg hover:bg-slate-100 transition-all duration-300 active:scale-95"
                >
                  Call Support: +91 85217 36139
                </a>
                <a
                  href="mailto:servenowofficial@gmail.com"
                  className="bg-transparent text-white px-8 py-4 rounded-xl font-bold text-lg border-2 border-slate-600 hover:bg-slate-800 hover:border-slate-500 transition-all duration-300 active:scale-95"
                >
                  Email Support
                </a>
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  )
}