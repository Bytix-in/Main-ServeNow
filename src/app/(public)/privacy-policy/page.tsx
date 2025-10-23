'use client'

import { motion } from 'framer-motion'
import { Shield, Lock, Eye, Database, Cookie, Link as LinkIcon, UserCheck, FileText } from 'lucide-react'
import { Comfortaa } from 'next/font/google'

const comfortaa = Comfortaa({ subsets: ['latin'] })

export default function PrivacyPolicyPage() {
  return (
    <div className={`min-h-screen bg-black ${comfortaa.className}`}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="relative z-10 pt-32">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8"
          >
            {/* Badge */}
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white text-sm font-medium mb-6 border border-white/20">
              <Shield className="w-4 h-4 mr-2" />
              Privacy & Data Protection
            </div>

            <h1 className="text-5xl font-bold text-white mb-6 leading-tight drop-shadow-lg">
              Privacy Policy
            </h1>
            
            <p className="text-lg text-gray-200 max-w-2xl mx-auto leading-relaxed drop-shadow-md">
              At ServeNow, your privacy is our top priority. This Privacy Policy explains how we collect, use, and protect your personal information.
            </p>
          </motion.div>
        </section>

        {/* Privacy Content */}
        <section className="bg-black/20 backdrop-blur-md py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="bg-black/80 backdrop-blur-lg p-8 rounded-3xl shadow-2xl border border-white/10 hover:border-white/30 hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] transition-all duration-500"
              >
                <div className="prose prose-invert max-w-none">
                  <div className="mb-8">
                    <p className="text-gray-300 mb-4">
                      <strong>Last updated:</strong> October 20, 2025
                    </p>
                    <p className="text-gray-300 mb-4">
                      At ServeNow, your privacy is our top priority. This Privacy Policy explains how we collect, use, and protect your personal information when you visit or use our website (servenow.in) and related services.
                    </p>
                    <p className="text-gray-300">
                      By continuing to use our platform, you consent to the practices described below.
                    </p>
                  </div>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <Database className="w-6 h-6 mr-3 text-blue-400" />
                      1. Information We Collect
                    </h2>
                    <p className="mb-4 text-gray-300">
                      We collect information necessary to provide and improve our restaurant technology services:
                    </p>
                    
                    <div className="space-y-4">
                      <div className="bg-black/60 p-4 rounded-lg border border-white/10">
                        <h3 className="font-semibold text-white mb-2">Personal Information</h3>
                        <p className="text-gray-300 text-sm">
                          Your name, email address, phone number, and business or billing details when you sign up, request a demo, or make a purchase.
                        </p>
                      </div>

                      <div className="bg-black/60 p-4 rounded-lg border border-white/10">
                        <h3 className="font-semibold text-white mb-2">Payment Information</h3>
                        <p className="text-gray-300 text-sm">
                          Processed securely through trusted third-party payment gateways (such as Cashfree or Razorpay). ServeNow does not store your payment details.
                        </p>
                      </div>

                      <div className="bg-black/60 p-4 rounded-lg border border-white/10">
                        <h3 className="font-semibold text-white mb-2">Technical Data</h3>
                        <p className="text-gray-300 text-sm">
                          Device information, browser type, IP address, and usage patterns collected via cookies and analytics tools to enhance your experience.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <Eye className="w-6 h-6 mr-3 text-green-400" />
                      2. How We Use Your Information
                    </h2>
                    <p className="mb-4 text-gray-300">
                      Your information is used only for legitimate business purposes, including:
                    </p>
                    <ul className="list-disc pl-6 mb-4 text-gray-300 space-y-2">
                      <li>To create and manage your ServeNow account</li>
                      <li>To process orders, payments, and subscriptions</li>
                      <li>To provide product updates, customer support, and technical assistance</li>
                      <li>To improve website performance and user experience</li>
                      <li>To send promotional or marketing communications (only with your explicit consent)</li>
                    </ul>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <UserCheck className="w-6 h-6 mr-3 text-purple-400" />
                      3. Data Sharing & Disclosure
                    </h2>
                    <p className="mb-4 text-gray-300">
                      ServeNow respects your data privacy. We never sell, rent, or trade your information. We may share your data only with:
                    </p>
                    
                    <div className="space-y-4 mb-4">
                      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                        <h3 className="font-semibold text-white mb-2">Service Providers</h3>
                        <p className="text-purple-200 text-sm">
                          Payment gateways, cloud hosting, analytics, or communication partners assisting in service delivery.
                        </p>
                      </div>

                      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                        <h3 className="font-semibold text-white mb-2">Legal Requirements</h3>
                        <p className="text-purple-200 text-sm">
                          When disclosure is required to comply with applicable law, regulation, or court order.
                        </p>
                      </div>
                    </div>

                    <p className="text-gray-300">
                      All third parties are bound by confidentiality and data protection obligations.
                    </p>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <Lock className="w-6 h-6 mr-3 text-red-400" />
                      4. Data Security
                    </h2>
                    <p className="mb-4 text-gray-300">
                      We apply industry-standard encryption and security practices to safeguard your data against unauthorized access, alteration, or disclosure.
                    </p>
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                      <p className="text-red-200 text-sm">
                        <strong>Important:</strong> However, as no digital platform is completely immune to risk, you acknowledge and accept potential inherent risks associated with online data transmission.
                      </p>
                    </div>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <Cookie className="w-6 h-6 mr-3 text-orange-400" />
                      5. Cookies and Analytics
                    </h2>
                    <p className="mb-4 text-gray-300">
                      ServeNow uses cookies and similar technologies to:
                    </p>
                    <ul className="list-disc pl-6 mb-4 text-gray-300 space-y-2">
                      <li>Remember your preferences and improve navigation</li>
                      <li>Analyze site traffic and usage patterns</li>
                      <li>Deliver relevant content and offers</li>
                    </ul>
                    <p className="text-gray-300">
                      You may choose to disable cookies through your browser settings, though some features of the site may not function optimally.
                    </p>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <LinkIcon className="w-6 h-6 mr-3 text-cyan-400" />
                      6. Third-Party Links
                    </h2>
                    <p className="text-gray-300">
                      Our platform may contain links to third-party websites or integrations (for example, payment or analytics partners). ServeNow is not responsible for the privacy practices or content of such external platforms.
                    </p>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <Shield className="w-6 h-6 mr-3 text-yellow-400" />
                      7. Your Rights
                    </h2>
                    <p className="mb-4 text-gray-300">
                      You have the right to:
                    </p>
                    <ul className="list-disc pl-6 mb-4 text-gray-300 space-y-2">
                      <li>Request access, correction, or deletion of your personal information</li>
                      <li>Withdraw consent to marketing communications at any time</li>
                      <li>Contact our support team for any data-related queries or requests</li>
                    </ul>
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                      <p className="text-yellow-200 text-sm">
                        To exercise these rights, please email <a href="mailto:servenowofficial@gmail.com" className="underline hover:text-yellow-100">servenowofficial@gmail.com</a>
                      </p>
                    </div>
                  </section>

                  <section className="mb-8">
                    <h2 className="text-2xl font-semibold mb-4 text-white flex items-center">
                      <FileText className="w-6 h-6 mr-3 text-indigo-400" />
                      8. Policy Updates
                    </h2>
                    <p className="mb-4 text-gray-300">
                      ServeNow may update this Privacy Policy periodically to reflect changes in technology, regulations, or our services. Updates will be posted on this page, and continued use of our website after any changes implies acceptance of the revised terms.
                    </p>
                    <p className="text-gray-300">
                      <strong>Last updated:</strong> October 20, 2025
                    </p>
                  </section>

                  <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6">
                    <h3 className="text-lg font-semibold mb-3 text-green-400">Contact Us</h3>
                    <p className="text-green-200 text-sm mb-4">
                      If you have any questions or concerns about this Privacy Policy or how we handle your data, please contact us:
                    </p>
                    <div className="space-y-2 text-green-200 text-sm">
                      <p><strong>Email:</strong> <a href="mailto:servenowofficial@gmail.com" className="underline hover:text-green-100">servenowofficial@gmail.com</a></p>
                      <p><strong>Phone:</strong> +91 85217 36139</p>
                      <p><strong>Address:</strong> Sijua, Bhubaneswar, Odisha 751019, India</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
