import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD
  }
})

export async function sendOTPEmail(
  email: string,
  otp: string,
  restaurantName: string
): Promise<boolean> {
  try {
    await transporter.sendMail({
      from: `"ServeNow Security" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'UPI Settings PIN Reset - OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">🔐 UPI PIN Reset</h1>
          </div>
          
          <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Hello <strong>${restaurantName}</strong>,
            </p>
            
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              You requested to reset your UPI Settings PIN. Use the OTP below to proceed:
            </p>
            
            <div style="background: white; padding: 25px; text-align: center; margin: 30px 0; border-radius: 8px; border: 2px dashed #667eea;">
              <div style="color: #9ca3af; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px;">
                Your OTP Code
              </div>
              <h1 style="color: #667eea; letter-spacing: 8px; margin: 0; font-size: 36px; font-weight: bold;">
                ${otp}
              </h1>
            </div>
            
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <p style="color: #92400e; margin: 0; font-size: 14px;">
                ⚠️ <strong>Important:</strong> This OTP will expire in <strong>5 minutes</strong>.
              </p>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              If you didn't request this PIN reset, please ignore this email and ensure your account is secure.
            </p>
            
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
                ServeNow - Restaurant Management System<br/>
                This is an automated email, please do not reply.
              </p>
            </div>
          </div>
        </div>
      `
    })
    return true
  } catch (error) {
    console.error('Failed to send OTP email:', error)
    return false
  }
}

export async function testEmailConnection(): Promise<boolean> {
  try {
    await transporter.verify()
    return true
  } catch (error) {
    console.error('Email service connection failed:', error)
    return false
  }
}

export async function sendLowStockNotification(
  email: string,
  restaurantName: string,
  lowStockItems: Array<{
    item_name: string
    quantity_available: number
    minimum_threshold: number
    unit: string
  }>
): Promise<{ success: boolean; error?: string }> {
  try {
    const itemsHtml = lowStockItems
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #374151;">
            ${item.item_name}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #dc2626; font-weight: bold;">
            ${Number(item.quantity_available).toFixed(2)} ${item.unit}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #6b7280;">
            ${Number(item.minimum_threshold).toFixed(2)} ${item.unit}
          </td>
        </tr>
      `
      )
      .join('')

    await transporter.sendMail({
      from: `"ServeNow Inventory Alert" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: `⚠️ Low Stock Alert - ${restaurantName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">⚠️ Low Stock Alert</h1>
          </div>
          
          <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              Hello <strong>${restaurantName}</strong>,
            </p>
            
            <p style="color: #374151; font-size: 16px; margin-bottom: 20px;">
              The following inventory items are running low and need to be restocked:
            </p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="background: #f3f4f6;">
                    <th style="padding: 12px; text-align: left; color: #6b7280; font-size: 14px; border-bottom: 2px solid #e5e7eb;">
                      Item Name
                    </th>
                    <th style="padding: 12px; text-align: center; color: #6b7280; font-size: 14px; border-bottom: 2px solid #e5e7eb;">
                      Current Stock
                    </th>
                    <th style="padding: 12px; text-align: center; color: #6b7280; font-size: 14px; border-bottom: 2px solid #e5e7eb;">
                      Minimum Threshold
                    </th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>
            </div>
            
            <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <p style="color: #991b1b; margin: 0; font-size: 14px;">
                <strong>Action Required:</strong> Please restock these items as soon as possible to avoid running out of stock.
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/restaurant/inventory" 
                 style="display: inline-block; background: #ef4444; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                View Inventory Dashboard
              </a>
            </div>
            
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
                ServeNow - Restaurant Management System<br/>
                This is an automated alert, please do not reply.
              </p>
            </div>
          </div>
        </div>
      `
    })

    return { success: true }
  } catch (error) {
    console.error('Failed to send low stock notification:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
