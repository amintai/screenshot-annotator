import { useState } from "react";
import { 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  Plus, 
  Upload, 
  Share2, 
  Download, 
  Eye, 
  MoreHorizontal,
  Calendar,
  Tag,
  Folder
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const ScreenshotsPage = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState("");

  // Mock data - replace with real data from API
  const screenshots = [
    {
      id: 1,
      title: "Homepage Feedback",
      thumbnail: "/api/placeholder/300/200",
      createdAt: "2024-01-15T10:30:00Z",
      annotations: 3,
      tags: ["feedback", "homepage"],
      folder: "Web Design",
      shared: true,
      views: 12,
      size: "1.2 MB"
    },
    {
      id: 2,
      title: "Dashboard Bug Report", 
      thumbnail: "/api/placeholder/300/200",
      createdAt: "2024-01-15T08:15:00Z",
      annotations: 7,
      tags: ["bug", "dashboard"],
      folder: "Bug Reports",
      shared: false,
      views: 5,
      size: "2.1 MB"
    },
    {
      id: 3,
      title: "Mobile UI Mockup",
      thumbnail: "/api/placeholder/300/200",
      createdAt: "2024-01-14T16:45:00Z",
      annotations: 2,
      tags: ["mobile", "ui", "mockup"],
      folder: "Mobile",
      shared: true,
      views: 28,
      size: "850 KB"
    },
    {
      id: 4,
      title: "Feature Request Flow",
      thumbnail: "/api/placeholder/300/200",
      createdAt: "2024-01-14T14:20:00Z",
      annotations: 5,
      tags: ["feature", "flow"],
      folder: "User Flow",
      shared: false,
      views: 7,
      size: "1.8 MB"
    },
    {
      id: 5,
      title: "API Documentation",
      thumbnail: "/api/placeholder/300/200", 
      createdAt: "2024-01-13T11:00:00Z",
      annotations: 4,
      tags: ["api", "docs"],
      folder: "Documentation",
      shared: true,
      views: 15,
      size: "940 KB"
    },
    {
      id: 6,
      title: "Color Palette Review",
      thumbnail: "/api/placeholder/300/200",
      createdAt: "2024-01-13T09:30:00Z", 
      annotations: 1,
      tags: ["design", "colors"],
      folder: "Design System",
      shared: false,
      views: 3,
      size: "650 KB"
    }
  ];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleScreenshotAction = (action: string, screenshotId: number) => {
    console.log(`${action} screenshot ${screenshotId}`);
  };

  const filteredScreenshots = screenshots.filter(screenshot =>
    screenshot.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    screenshot.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Screenshots</h1>
          <p className="text-muted-foreground">
            Manage and organize your annotated screenshots
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Screenshot
          </Button>
          <Button variant="outline">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </Button>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-4 w-full lg:w-auto">
          {/* Search */}
          <div className="relative flex-1 lg:w-80">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search screenshots..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filters */}
          <Select>
            <SelectTrigger className="w-32">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="shared">Shared</SelectItem>
              <SelectItem value="private">Private</SelectItem>
              <SelectItem value="recent">Recent</SelectItem>
            </SelectContent>
          </Select>

          <Select>
            <SelectTrigger className="w-32">
              <Folder className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Folder" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Folders</SelectItem>
              <SelectItem value="web-design">Web Design</SelectItem>
              <SelectItem value="mobile">Mobile</SelectItem>
              <SelectItem value="bug-reports">Bug Reports</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Screenshots Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredScreenshots.map((screenshot) => (
            <Card key={screenshot.id} className="group hover-lift overflow-hidden">
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={screenshot.thumbnail}
                  alt={screenshot.title}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
                
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => handleScreenshotAction('view', screenshot.id)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleScreenshotAction('share', screenshot.id)}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleScreenshotAction('download', screenshot.id)}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>

                {/* Status Badge */}
                {screenshot.shared && (
                  <Badge className="absolute top-2 right-2 bg-success">
                    Shared
                  </Badge>
                )}
              </div>

              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold truncate">{screenshot.title}</h3>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Eye className="mr-2 h-4 w-4" />
                        View
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Share2 className="mr-2 h-4 w-4" />
                        Share
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Download className="mr-2 h-4 w-4" />
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive">
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="mr-1 h-3 w-3" />
                    {formatDate(screenshot.createdAt)}
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {screenshot.annotations} annotations
                    </span>
                    <span className="text-muted-foreground">
                      {screenshot.views} views
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {screenshot.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredScreenshots.map((screenshot) => (
            <Card key={screenshot.id} className="hover:bg-muted/50 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-12 bg-muted rounded overflow-hidden flex-shrink-0">
                    <img
                      src={screenshot.thumbnail}
                      alt={screenshot.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold truncate">{screenshot.title}</h3>
                      {screenshot.shared && (
                        <Badge variant="secondary" className="text-xs">Shared</Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <span>{formatDate(screenshot.createdAt)}</span>
                      <span>{screenshot.annotations} annotations</span>
                      <span>{screenshot.views} views</span>
                      <span>{screenshot.size}</span>
                    </div>

                    <div className="flex items-center space-x-2 mt-2">
                      <Folder className="h-3 w-3" />
                      <span className="text-xs text-muted-foreground">{screenshot.folder}</span>
                      <div className="flex gap-1 ml-4">
                        {screenshot.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => handleScreenshotAction('view', screenshot.id)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleScreenshotAction('share', screenshot.id)}>
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleScreenshotAction('download', screenshot.id)}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>Edit</DropdownMenuItem>
                        <DropdownMenuItem>Duplicate</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive">
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {filteredScreenshots.length === 0 && (
        <Card className="p-12 text-center">
          <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No screenshots found</h3>
          <p className="text-muted-foreground mb-6">
            {searchTerm 
              ? `No screenshots match "${searchTerm}". Try a different search term.`
              : "Get started by creating your first screenshot or uploading an image."
            }
          </p>
          <div className="flex justify-center gap-2">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Screenshot
            </Button>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Upload Image
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};