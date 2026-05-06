import { BookOpen, Store, LogOut, ChevronDown, Package } from "lucide-react";
import { BRAND_NAME, PORTAL_PRODUCT_NAME } from "@/lib/brand";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const navItems = [
  { title: "Cardápio", url: "/menu", icon: BookOpen },
  { title: "Pedidos", url: "/orders", icon: Package },
  { title: "Minha Loja", url: "/store", icon: Store },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, currentStore, stores, setCurrentStore } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        {/* Brand */}
        <SidebarGroup>
          <div className="flex items-center gap-3 px-2 py-4">
            <BrandLogo size="sm" className="flex-shrink-0 shadow-none ring-1 ring-sidebar-border" />
            {!collapsed && (
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-bold text-sidebar-foreground text-sm leading-tight truncate">
                  {BRAND_NAME}
                </span>
                <span className="text-[11px] text-sidebar-foreground/70 leading-snug truncate">
                  {PORTAL_PRODUCT_NAME}
                </span>
              </div>
            )}
          </div>
        </SidebarGroup>

        {/* Store Selector */}
        {!collapsed && stores.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Loja</SidebarGroupLabel>
            <SidebarGroupContent>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="w-full justify-between text-left font-normal text-sidebar-foreground hover:bg-sidebar-accent"
                  >
                    <span className="truncate text-sm">{currentStore?.name || "Selecionar"}</span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  {stores.map((store) => (
                    <DropdownMenuItem
                      key={store.id}
                      onClick={() => setCurrentStore(store)}
                      className={store.id === currentStore?.id ? "bg-accent" : ""}
                    >
                      {store.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Nav */}
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className="hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              {!collapsed && <span>Sair</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
