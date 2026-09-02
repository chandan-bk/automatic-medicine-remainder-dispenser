import { createFileRoute } from "@tanstack/react-router";
import { User, Phone, Heart, Shield, ChevronRight, Bluetooth, Wifi, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user, signOut } = useAuth();

  const menuSections = [
    {
      title: "Device",
      items: [
        { icon: Bluetooth, label: "Connect Dispenser", desc: "Pair your IoT device" },
        { icon: Wifi, label: "Device Status", desc: "Online · Battery 87%" },
      ],
    },
    {
      title: "Personal",
      items: [
        { icon: User, label: "Patient Profile", desc: "Name, age, blood group" },
        { icon: Phone, label: "Emergency Contact", desc: "+91 98765 43210" },
        { icon: Heart, label: "Health Conditions", desc: "Diabetes, Hypertension" },
      ],
    },
    {
      title: "Settings",
      items: [
        { icon: Shield, label: "Privacy & Security", desc: "Data & permissions" },
      ],
    },
  ];

  return (
    <div className="px-5 pb-24 pt-6">
      {/* Avatar */}
      <div className="flex flex-col items-center">
        <div
          className="flex h-20 w-20 items-center justify-center rounded-full bg-primary"
          style={{ boxShadow: "var(--shadow-elevated)" }}
        >
          <User size={36} className="text-primary-foreground" />
        </div>
        <h1 className="mt-3 text-lg font-bold text-foreground">
          {user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Patient"}
        </h1>
        <p className="text-xs text-muted-foreground">{user?.email || "TabletTime"}</p>
      </div>

      {/* Menus */}
      {menuSections.map((section, si) => (
        <div
          key={section.title}
          className="mt-6"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {section.title}
          </p>
          <div className="overflow-hidden rounded-2xl bg-card" style={{ boxShadow: "var(--shadow-card)" }}>
            {section.items.map((item, i) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted ${
                    i > 0 ? "border-t border-border" : ""
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <Icon size={18} className="text-secondary-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{item.desc}</p>
                  </div>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Logout */}
      <div className="mt-6">
        <button
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-destructive/10 py-3.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/20"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
}