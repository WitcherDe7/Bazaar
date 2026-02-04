"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { Profile } from "@/lib/types"

export default function AccountPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState({
    full_name: "",
    avatar_url: "",
  })

  useEffect(() => {
    const fetchProfile = async () => {
      const supabase = createClient()
      
      // Get the current user session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError || !session) {
        router.push("/auth/login?redirect=/account")
        return
      }

      // Fetch the user's profile
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single()
        

      if (error) {
        console.error("Error fetching profile:", error)
        toast.error("Failed to load profile")
        setIsLoading(false)
        return
      }

      if (data) {
        setProfile(data)
        setFormData({
          full_name: data.full_name || "",
          avatar_url: data.avatar_url || "",
        })
      }
      setIsLoading(false)
    }

    fetchProfile()
  }, [router])

  const handleSave = async () => {
    if (!profile) return

    setIsSaving(true)
    try {
      const supabase = createClient()
      
      // Get current session to ensure user is authenticated
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        toast.error("You need to be logged in to update your profile")
        return
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          avatar_url: formData.avatar_url,
          updated_at: new Date().toISOString(), // Add updated timestamp
        })
        .eq("id", profile.id)

      if (error) throw error

      // Update local profile state
      setProfile({
        ...profile,
        full_name: formData.full_name,
        avatar_url: formData.avatar_url,
      })
      
      toast.success("Profile updated successfully")
    } catch (error: any) {
      console.error("Error updating profile:", error)
      toast.error(error.message || "Failed to update profile")
    } finally {
      setIsSaving(false)
    }
  }

  const handleSignOut = async () => {
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signOut()
      
      if (error) throw error
      
      router.push("/auth/login")
      toast.success("Signed out successfully")
    } catch (error: any) {
      toast.error(error.message || "Failed to sign out")
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-8">
            <div className="animate-pulse space-y-4">
              <div className="h-20 w-20 rounded-full bg-muted" />
              <div className="h-4 w-48 bg-muted rounded" />
              <div className="h-4 w-32 bg-muted rounded" />
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage 
                  src={formData.avatar_url || undefined} 
                  alt={formData.full_name || "User avatar"}
                />
                <AvatarFallback className="text-2xl">
                  {(formData.full_name || profile?.email || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-medium text-lg">{formData.full_name || "No name set"}</p>
                <p className="text-sm text-muted-foreground">{profile?.email}</p>
                {formData.avatar_url && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Avatar URL: {formData.avatar_url.length > 50 
                      ? `${formData.avatar_url.substring(0, 50)}...` 
                      : formData.avatar_url}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Enter your full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={profile?.email || ""}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed here
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="avatar_url">Avatar URL</Label>
              <Input
                id="avatar_url"
                type="url"
                value={formData.avatar_url}
                onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                placeholder="https://example.com/avatar.jpg"
              />
              <p className="text-xs text-muted-foreground">
                Enter a direct image URL for your profile picture
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
              <Button 
                variant="outline" 
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>Your account information</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-sm text-muted-foreground">Member Since</dt>
                <dd className="font-medium">
                  {profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      })
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Last Updated</dt>
                <dd className="font-medium">
                  {profile?.updated_at
                    ? new Date(profile.updated_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      })
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Account Type</dt>
                <dd className="font-medium">
                  <span className={`px-2 py-1 rounded-full text-xs ${profile?.is_admin 
                    ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300" 
                    : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"}`}>
                    {profile?.is_admin ? "Administrator" : "Customer"}
                  </span>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Additional account management card */}
        <Card>
          <CardHeader>
            <CardTitle>Account Management</CardTitle>
            <CardDescription>Additional account options</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={profile?.id || ""}
                onChange={async (e) => {
                  const supabase = createClient()
                  const { error } = await supabase
                    .from("profiles")
                    .update({ phone: e.target.value })
                    .eq("id", profile?.id)
                  
                  if (!error) {
                    setProfile(prev => prev ? { ...prev, phone: e.target.value } : null)
                    toast.success("Phone number updated")
                  }
                }}
              />
            </div>
            
            <div className="pt-4 border-t">
              <Button 
                variant="destructive" 
                size="sm"
                onClick={async () => {
                  if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
                    toast.info("Account deletion not implemented in this demo")
                  }
                }}
              >
                Delete Account
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                This will permanently delete your account and all associated data.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}