import nodemailer from 'nodemailer'

// Email configuration
const createTransporter = () => {
  console.log('Creating email transporter...')
  console.log('Email user:', process.env.EMAIL_USER ? 'Set' : 'Not set')
  console.log('Email password:', process.env.EMAIL_APP_PASSWORD ? 'Set (length: ' + process.env.EMAIL_APP_PASSWORD.length + ')' : 'Not set')
  
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER, // Your Gmail address
      pass: process.env.EMAIL_APP_PASSWORD // Gmail App Password (not regular password)
    },
    debug: true, // Enable debug output
    logger: true // Log to console
  })
}

// Low stock notification email template
const createLowStockEmailTemplate = (restaurantName: string, lowStockItems: any[]) => {
  const itemsList = lowStockItems.map(item => 
    `• ${item.item_name} - ${item.quantity_available} ${item.unit} remaining (Threshold: ${item.minimum_threshold} ${item.unit})`
  ).join('\n')

  return {
    subject: `🚨 Low Stock Alert - ${restaurantName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
          <h2 style="color: #dc3545; margin: 0;">🚨 Low Stock Alert</h2>
          <p style="color: #6c757d; margin: 10px 0 0 0;">Restaurant: ${restaurantName}</p>
        </div>
        
        <div style="padding: 20px; background-color: white;">
          <p style="font-size: 16px; margin: 0 0 15px 0;">The following inventory items are running low:</p>
          
          <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <pre style="margin: 0; font-family: Arial, sans-serif; font-size: 14px; line-height: 1.5;">${itemsList}</pre>
          </div>
          
          <p style="font-size: 14px; color: #6c757d; margin: 20px 0 0 0;">
            Please restock these items to avoid running out during service hours.
          </p>
          
          <div style="margin-top: 20px; padding: 15px; background-color: #e7f3ff; border-radius: 5px;">
            <p style="margin: 0; font-size: 14px; color: #0066cc;">
              <strong>💡 Tip:</strong> You can manage your inventory and add new stock items in your ServeNow dashboard.
            </p>
          </div>
        </div>
        
        <div style="text-align: center; padding: 20px; background-color: #f8f9fa; border-radius: 0 0 8px 8px;">
          <p style="margin: 0; font-size: 12px; color: #6c757d;">
            This is an automated notification from www.servenow.in
          </p>
        </div>
      </div>
    `,
    text: `
Low Stock Alert - ${restaurantName}

The following inventory items are running low:

${itemsList}

Please restock these items to avoid running out during service hours.

This is an automated notification from ServeNow Inventory Management System.
    `
  }
}

// Send low stock notification email
export async function sendLowStockNotification(
  restaurantEmail: string,
  restaurantName: string,
  lowStockItems: any[]
) {
  try {
    console.log('=== Starting sendLowStockNotification ===')
    console.log('Restaurant email:', restaurantEmail)
    console.log('Restaurant name:', restaurantName)
    console.log('Low stock items count:', lowStockItems.length)
    
    if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
      console.error('Email configuration missing. Please set EMAIL_USER and EMAIL_APP_PASSWORD environment variables.')
      return { success: false, error: 'Email configuration missing' }
    }

    if (!restaurantEmail) {
      console.error('Restaurant email not provided')
      return { success: false, error: 'Restaurant email not provided' }
    }

    if (lowStockItems.length === 0) {
      console.log('No low stock items to notify about')
      return { success: true, message: 'No low stock items' }
    }

    console.log('Creating transporter...')
    const transporter = createTransporter()
    
    console.log('Testing transporter connection...')
    await transporter.verify()
    console.log('Transporter verified successfully')
    
    console.log('Creating email template...')
    const emailTemplate = createLowStockEmailTemplate(restaurantName, lowStockItems)

    const mailOptions = {
      from: `"ServeNow Inventory" <${process.env.EMAIL_USER}>`,
      to: restaurantEmail,
      subject: emailTemplate.subject,
      text: emailTemplate.text,
      html: emailTemplate.html
    }

    console.log('Mail options:', {
      from: mailOptions.from,
      to: mailOptions.to,
      subject: mailOptions.subject
    })

    console.log('Sending email...')
    const result = await transporter.sendMail(mailOptions)
    console.log('Low stock notification sent successfully:', result.messageId)
    
    return { 
      success: true, 
      messageId: result.messageId,
      itemsCount: lowStockItems.length
    }

  } catch (error: any) {
    console.error('Failed to send low stock notification:', error)
    return { 
      success: false, 
      error: error.message 
    }
  }
}

// Test email function
export async function sendTestEmail(restaurantEmail: string, restaurantName: string) {
  const testItems = [
    {
      item_name: 'Rice',
      quantity_available: 2,
      unit: 'kg',
      minimum_threshold: 5
    },
    {
      item_name: 'Chicken',
      quantity_available: 1,
      unit: 'kg', 
      minimum_threshold: 3
    }
  ]

  return await sendLowStockNotification(restaurantEmail, restaurantName, testItems)
}

