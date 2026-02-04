// components/admin/toggle-role-button.tsx
"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Shield, User, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface ToggleRoleButtonProps {
  userId: string
  currentRole: "admin" | "customer"
}

export function ToggleRoleButton({ userId, currentRole }: ToggleRoleButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  const toggleRole = async () => {
    setIsLoading(true)
    
    try {
      const newRole = currentRole === "admin" ? false : true
      
      const { error } = await supabase
        .from("profiles")
        .update({ is_admin: newRole })
        .eq("id", userId)

      if (error) throw error

      toast.success(
        `User role updated to ${newRole ? "Admin" : "Customer"}`
      )
      
      // Refresh the page to show updated role
      window.location.reload()
      
    } catch (error: any) {
      toast.error(`Failed to update role: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  if (currentRole === "admin") {
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <User className="h-4 w-4" />
            )}
            Make Customer
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Admin Privileges</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove admin privileges from this user. They will no longer have access to admin features.
              Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={toggleRole}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Admin
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isLoading}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Shield className="h-4 w-4" />
          )}
          Make Admin
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Grant Admin Privileges</AlertDialogTitle>
          <AlertDialogDescription>
            This user will gain full access to admin features including user management,
            product management, and order processing. Are you sure you want to continue?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={toggleRole}>
            Grant Admin Access
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}