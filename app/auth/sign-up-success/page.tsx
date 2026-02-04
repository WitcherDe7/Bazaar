"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle } from "lucide-react"

export default function SignUpSuccessPage() {
  const [userInfo, setUserInfo] = useState({ email: "", name: "" })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const email = localStorage.getItem('signup_email') || ""
      const name = localStorage.getItem('signup_name') || ""
      setUserInfo({ email, name })
      
      // Clear the stored data
      localStorage.removeItem('signup_email')
      localStorage.removeItem('signup_name')
    }
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-gray-50">
      <Card className="w-full max-w-md text-center shadow-lg">
        <CardHeader className="space-y-4">
          <div className="mx-auto rounded-full bg-green-100 p-3">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <CardTitle className="text-2xl">Account Created Successfully!</CardTitle>
          <CardDescription>
            We've sent a confirmation email to your inbox
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg bg-blue-50 p-4 text-left">
            <p className="font-medium">What's next?</p>
            <ul className="mt-2 space-y-2 text-sm text-blue-800">
              <li>• Check your email: <strong>{userInfo.email}</strong></li>
              <li>• Click the confirmation link in the email</li>
              <li>• Check your spam folder if you don't see it</li>
              <li>• Once confirmed, you can sign in to your account</li>
            </ul>
          </div>
          
          <div className="text-sm text-muted-foreground">
            <p>Welcome to ShopVerse, {userInfo.name || "new member"}! 🎉</p>
          </div>

          <div className="space-y-3">
            <Button asChild className="w-full">
              <Link href="/auth/login">Sign In to Your Account</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Continue Shopping</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}