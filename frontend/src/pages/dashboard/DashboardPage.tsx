import { Upload, Plus, TrendingUp, Users, Zap, Image as ImageIcon, Share2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const DashboardPage = () => {
  // Mock data - replace with real data from API
  const stats = [
    {
      title: "Screenshots Created",
      value: "847",
      change: "+12%",
      changeType: "positive",
      icon: ImageIcon,
      description: "This month"
    },
    {
      title: "Annotations Added", 
      value: "2,143",
      change: "+8%",
      changeType: "positive",
      icon: Zap,
      description: "Total annotations"
    },
    {
      title: "Screenshots Shared",
      value: "156",
      change: "+23%",
      changeType: "positive", 
      icon: Share2,
      description: "Public shares"
    },
    {
      title: "Team Members",
      value: "4",
      change: "+1",
      changeType: "neutral",
      icon: Users,
      description: "Active users"
    }
  ];

  const recentScreenshots = [
    {
      id: 1,
      title: "Homepage Feedback",
      thumbnail: "/api/placeholder/120/80",
      createdAt: "2 hours ago",
      annotations: 3,
      shared: true
    },
    {
      id: 2,
      title: "Dashboard Bug Report",
      thumbnail: "/api/placeholder/120/80", 
      createdAt: "5 hours ago",
      annotations: 7,
      shared: false
    },
    {
      id: 3,
      title: "Feature Request UI",
      thumbnail: "/api/placeholder/120/80",
      createdAt: "1 day ago", 
      annotations: 2,
      shared: true
    },
    {
      id: 4,
      title: "Mobile Responsiveness",
      thumbnail: "/api/placeholder/120/80",
      createdAt: "2 days ago",
      annotations: 5,
      shared: false
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back! Here's what's happening with your screenshots.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Button size="lg" className="flex-1 sm:flex-none">
          <Plus className="mr-2 h-5 w-5" />
          New Screenshot
        </Button>
        <Button size="lg" variant="outline" className="flex-1 sm:flex-none">
          <Upload className="mr-2 h-5 w-5" />
          Upload Image
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center text-xs text-muted-foreground">
                  <TrendingUp className={`mr-1 h-3 w-3 ${
                    stat.changeType === 'positive' ? 'text-success' : 'text-muted-foreground'
                  }`} />
                  <span className={
                    stat.changeType === 'positive' ? 'text-success' : 'text-muted-foreground'
                  }>
                    {stat.change}
                  </span>
                  <span className="ml-1">{stat.description}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Usage & Recent Screenshots */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Usage Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Usage This Month</CardTitle>
            <CardDescription>Screenshots created vs plan limit</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span>Screenshots</span>
                  <span>847 / 1,000</span>
                </div>
                <Progress value={84.7} className="h-2" />
              </div>
              
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span>Storage Used</span>
                  <span>2.1 GB / 10 GB</span>
                </div>
                <Progress value={21} className="h-2" />
              </div>

              <div className="pt-4 border-t">
                <Badge variant="secondary" className="w-full justify-center">
                  Pro Plan
                </Badge>
                <Button variant="link" className="w-full mt-2 p-0">
                  Upgrade Plan
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Screenshots */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Screenshots</CardTitle>
                <CardDescription>Your latest annotated screenshots</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentScreenshots.map((screenshot) => (
                <div key={screenshot.id} className="flex items-center space-x-4 p-3 hover:bg-muted/50 rounded-lg transition-colors">
                  <div className="w-16 h-12 bg-muted rounded overflow-hidden flex-shrink-0">
                    <img 
                      src={screenshot.thumbnail} 
                      alt={screenshot.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{screenshot.title}</p>
                    <div className="flex items-center space-x-3 text-sm text-muted-foreground">
                      <span>{screenshot.createdAt}</span>
                      <span>•</span>
                      <span>{screenshot.annotations} annotations</span>
                      {screenshot.shared && (
                        <>
                          <span>•</span>
                          <Badge variant="secondary" className="text-xs">Shared</Badge>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <Button variant="ghost" size="sm">
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest actions from you and your team</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              {
                action: "Created new screenshot",
                target: "Homepage Feedback",
                time: "2 hours ago",
                user: "You"
              },
              {
                action: "Shared screenshot", 
                target: "Mobile Responsiveness",
                time: "4 hours ago",
                user: "Sarah Chen"
              },
              {
                action: "Added 3 annotations to",
                target: "Dashboard Bug Report", 
                time: "6 hours ago",
                user: "You"
              },
              {
                action: "Joined the team",
                target: "",
                time: "1 day ago",
                user: "Mike Johnson"
              }
            ].map((activity, index) => (
              <div key={index} className="flex items-center space-x-4 text-sm">
                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-primary rounded-full" />
                </div>
                <div className="flex-1">
                  <span className="font-medium">{activity.user}</span>
                  <span className="text-muted-foreground"> {activity.action} </span>
                  {activity.target && (
                    <span className="font-medium">{activity.target}</span>
                  )}
                </div>
                <span className="text-muted-foreground">{activity.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};