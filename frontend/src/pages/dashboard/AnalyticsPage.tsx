import { useState } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Eye, 
  Share2, 
  Download, 
  Calendar,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";

export const AnalyticsPage = () => {
  const [timeRange, setTimeRange] = useState("30d");

  // Mock analytics data
  const usageData = [
    { date: "Jan 1", screenshots: 12, annotations: 28, shares: 5 },
    { date: "Jan 8", screenshots: 19, annotations: 45, shares: 8 },
    { date: "Jan 15", screenshots: 24, annotations: 62, shares: 12 },
    { date: "Jan 22", screenshots: 31, annotations: 78, shares: 15 },
    { date: "Jan 29", screenshots: 28, annotations: 71, shares: 13 },
    { date: "Feb 5", screenshots: 35, annotations: 89, shares: 18 },
    { date: "Feb 12", screenshots: 42, annotations: 104, shares: 22 },
  ];

  const popularToolsData = [
    { name: "Arrow", value: 35, color: "#6366f1" },
    { name: "Text", value: 28, color: "#10b981" },
    { name: "Highlight", value: 20, color: "#f59e0b" },
    { name: "Blur", value: 12, color: "#ef4444" },
    { name: "Shape", value: 5, color: "#8b5cf6" }
  ];

  const topScreenshotsData = [
    { name: "Homepage Feedback", views: 142, shares: 28, annotations: 15 },
    { name: "Mobile UI Review", views: 98, shares: 19, annotations: 12 },
    { name: "Dashboard Bug Report", views: 87, shares: 12, annotations: 23 },
    { name: "API Documentation", views: 76, shares: 15, annotations: 8 },
    { name: "Feature Mockup", views: 64, shares: 11, annotations: 7 }
  ];

  const metrics = [
    {
      title: "Total Screenshots",
      value: "847",
      change: "+12.5%",
      changeType: "positive",
      icon: Calendar,
      description: "vs last month"
    },
    {
      title: "Total Views",
      value: "3,249",
      change: "+18.2%", 
      changeType: "positive",
      icon: Eye,
      description: "vs last month"
    },
    {
      title: "Screenshots Shared",
      value: "156",
      change: "+23.1%",
      changeType: "positive",
      icon: Share2,
      description: "vs last month"
    },
    {
      title: "Downloads",
      value: "89",
      change: "-5.3%",
      changeType: "negative", 
      icon: Download,
      description: "vs last month"
    }
  ];

  const teamActivity = [
    { user: "John Doe", screenshots: 45, annotations: 127, shares: 23 },
    { user: "Sarah Chen", screenshots: 38, annotations: 98, shares: 19 },
    { user: "Mike Johnson", screenshots: 29, annotations: 76, shares: 12 },
    { user: "Lisa Wong", screenshots: 22, annotations: 54, shares: 8 }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">
            Track your screenshot usage and team performance
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          const isPositive = metric.changeType === 'positive';
          
          return (
            <Card key={index} className="hover-lift">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metric.value}</div>
                <div className="flex items-center text-xs">
                  {isPositive ? (
                    <ArrowUp className="mr-1 h-3 w-3 text-success" />
                  ) : (
                    <ArrowDown className="mr-1 h-3 w-3 text-destructive" />
                  )}
                  <span className={isPositive ? 'text-success' : 'text-destructive'}>
                    {metric.change}
                  </span>
                  <span className="text-muted-foreground ml-1">{metric.description}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tools">Tool Usage</TabsTrigger>
          <TabsTrigger value="team">Team Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Usage Trends */}
          <Card>
            <CardHeader>
              <CardTitle>Usage Trends</CardTitle>
              <CardDescription>Screenshots created, annotations added, and shares over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={usageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="screenshots" 
                    stroke="#6366f1" 
                    strokeWidth={2}
                    name="Screenshots"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="annotations" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    name="Annotations"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="shares" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    name="Shares"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Performing Screenshots */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Screenshots</CardTitle>
              <CardDescription>Most viewed and shared screenshots this month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topScreenshotsData.map((screenshot, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50">
                    <div className="flex items-center space-x-3">
                      <Badge variant="secondary" className="w-6 h-6 rounded-full p-0 flex items-center justify-center text-xs">
                        {index + 1}
                      </Badge>
                      <div>
                        <p className="font-medium">{screenshot.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {screenshot.annotations} annotations
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="flex items-center text-muted-foreground">
                        <Eye className="mr-1 h-3 w-3" />
                        {screenshot.views}
                      </div>
                      <div className="flex items-center text-muted-foreground">
                        <Share2 className="mr-1 h-3 w-3" />
                        {screenshot.shares}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tools" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Popular Annotation Tools */}
            <Card>
              <CardHeader>
                <CardTitle>Popular Annotation Tools</CardTitle>
                <CardDescription>Most used annotation tools this month</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={popularToolsData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {popularToolsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  {popularToolsData.map((tool, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: tool.color }}
                      />
                      <span className="text-sm">{tool.name}</span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {tool.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Tool Usage Over Time */}
            <Card>
              <CardHeader>
                <CardTitle>Tool Usage Trends</CardTitle>
                <CardDescription>Usage of different annotation tools over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={usageData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="annotations" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="team" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Performance</CardTitle>
              <CardDescription>Individual team member activity and contributions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {teamActivity.map((member, index) => (
                  <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">
                          {member.user.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{member.user}</p>
                        <p className="text-sm text-muted-foreground">Team Member</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-8 text-center">
                      <div>
                        <div className="text-lg font-semibold">{member.screenshots}</div>
                        <div className="text-xs text-muted-foreground">Screenshots</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold">{member.annotations}</div>
                        <div className="text-xs text-muted-foreground">Annotations</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold">{member.shares}</div>
                        <div className="text-xs text-muted-foreground">Shares</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};