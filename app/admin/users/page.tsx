// app/admin/users/page.tsx
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreVertical, Shield, User, Mail, Calendar } from "lucide-react"
import { format } from "date-fns"
import { ToggleRoleButton } from "@/components/admin/toggle-role-button"

export default async function AdminUsersPage() {
  const supabase = await createClient()

  // Get current user
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  
  // Try multiple methods to fetch users
  let users: any[] = []
  
  // Method 1: Try to fetch from profiles table with admin rights
  try {
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
    
    if (!error && profiles) {
      users = profiles
    }
  } catch (error) {
    console.error("Profiles fetch error:", error)
  }

  // Method 2: If profiles fetch didn't work or returned empty, try auth admin API
  if (users.length === 0) {
    try {
      // Use admin API to bypass RLS (requires service role key or admin privileges)
      const { data: authUsers, error } = await supabase.auth.admin.listUsers()
      
      if (!error && authUsers) {
        // Transform auth users to match profile format
        users = authUsers.users.map(authUser => ({
          id: authUser.id,
          email: authUser.email,
          full_name: authUser.user_metadata?.full_name || 
                    authUser.user_metadata?.name || 
                    authUser.email?.split('@')[0] || 
                    "User",
          avatar_url: authUser.user_metadata?.avatar_url || 
                     authUser.user_metadata?.picture || 
                     "",
          phone: authUser.phone || "",
          is_admin: authUser.user_metadata?.is_admin || false,
          created_at: authUser.created_at,
          updated_at: authUser.updated_at
        }))
      }
    } catch (error) {
      console.error("Auth admin fetch error:", error)
    }
  }

  // Method 3: Try direct function call or RPC if available
  if (users.length === 0) {
    try {
      const { data, error } = await supabase.rpc('get_all_users_with_profiles')
      if (!error && data) {
        users = data
      }
    } catch (error) {
      console.error("RPC fetch error:", error)
    }
  }

  // Check if current user is admin (from their profile if available)
  const currentUserProfile = users.find(u => u.id === currentUser?.id)
  const isCurrentUserAdmin = currentUserProfile?.is_admin || false

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold">Users</h1>
        <p className="text-muted-foreground">Manage registered users</p>
      </div>

      {/* Stats Summary */}
      <div className="grid gap-4 mb-6 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Admins
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users.filter(u => u.is_admin).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Customers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users.filter(u => !u.is_admin).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              New This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users.filter(u => {
                const created = new Date(u.created_at)
                const now = new Date()
                return created.getMonth() === now.getMonth() && 
                       created.getFullYear() === now.getFullYear()
              }).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Users</CardTitle>
            <div className="text-sm text-muted-foreground">
              Showing {users.length} users
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {users.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isCurrentUser = user.id === currentUser?.id
                  
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={user.avatar_url || undefined} />
                            <AvatarFallback>
                              {(user.full_name || user.email || "U")
                                .charAt(0)
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {user.full_name || "No name"}
                              {isCurrentUser && (
                                <span className="ml-2 text-xs text-muted-foreground">
                                  (You)
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ID: {user.id.substring(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span>{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-muted-foreground">
                                {user.phone}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">
                            {format(new Date(user.created_at), "MMM d, yyyy")}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.is_admin ? (
                          <Badge className="flex items-center gap-1 w-fit">
                            <Shield className="h-3 w-3" />
                            Admin
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                            <User className="h-3 w-3" />
                            Customer
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {isCurrentUserAdmin && !isCurrentUser && (
                            <ToggleRoleButton
                              userId={user.id}
                              currentRole={user.is_admin ? "admin" : "customer"}
                            />
                          )}
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {isCurrentUser ? (
                                <DropdownMenuItem disabled>
                                  Cannot manage yourself
                                </DropdownMenuItem>
                              ) : (
                                <>
                                  <DropdownMenuItem>
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    Send Message
                                  </DropdownMenuItem>
                                  {isCurrentUserAdmin && (
                                    <DropdownMenuItem className="text-destructive">
                                      Delete User
                                    </DropdownMenuItem>
                                  )}
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No users found</p>
              <p className="text-sm text-muted-foreground mt-2">
                This could be due to permission restrictions. 
                Make sure you have admin privileges.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}