"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

export default function TestSupabasePage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<any>(null)

  const testConnection = async () => {
    setLoading(true)
    setResult(null)
    setError(null)
    
    try {
      // First, check if environment variables are loaded
      console.log("Environment check:")
      console.log("NEXT_PUBLIC_SUPABASE_URL exists:", !!process.env.NEXT_PUBLIC_SUPABASE_URL)
      console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY exists:", !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        console.log("URL (first 30 chars):", process.env.NEXT_PUBLIC_SUPABASE_URL.substring(0, 30) + "...")
      }
      
      // Test simple fetch to Supabase
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, {
        headers: {
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
        }
      })
      
      if (response.ok) {
        setResult({
          status: response.status,
          statusText: response.statusText,
          url: process.env.NEXT_PUBLIC_SUPABASE_URL
        })
      } else {
        setError({
          status: response.status,
          statusText: response.statusText,
          url: process.env.NEXT_PUBLIC_SUPABASE_URL
        })
      }
    } catch (err: any) {
      console.error("Connection error:", err)
      setError({
        message: err.message,
        stack: err.stack
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Supabase Connection Test</h1>
      
      <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
        <h2 className="font-bold mb-2">Debug Information:</h2>
        <p className="text-sm">
          <strong>NODE_ENV:</strong> {process.env.NODE_ENV}<br />
          <strong>URL exists:</strong> {!!process.env.NEXT_PUBLIC_SUPABASE_URL ? "Yes" : "No"}<br />
          <strong>Key exists:</strong> {!!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Yes" : "No"}
        </p>
      </div>
      
      <Button onClick={testConnection} disabled={loading} className="mb-4">
        {loading ? "Testing..." : "Test Supabase Connection"}
      </Button>
      
      {result && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded">
          <h2 className="font-bold text-green-700 mb-2">✅ Connection Successful!</h2>
          <pre className="text-sm overflow-auto">{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
      
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded">
          <h2 className="font-bold text-red-700 mb-2">❌ Connection Failed</h2>
          <pre className="text-sm overflow-auto">{JSON.stringify(error, null, 2)}</pre>
        </div>
      )}
      
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded">
        <h2 className="font-bold mb-2">Troubleshooting Steps:</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm">
          <li>Check your <code>.env.local</code> file exists in the project root</li>
          <li>Make sure variables start with <code>NEXT_PUBLIC_</code></li>
          <li>Restart the dev server after changing environment variables</li>
          <li>Verify your Supabase project is active</li>
          <li>Check browser console for CORS errors</li>
        </ol>
      </div>
    </div>
  )
}