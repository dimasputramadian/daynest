export type AppRole = "user" | "admin";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          role: AppRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          role?: AppRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          user_id: string;
          theme: "system" | "light" | "dark";
          timezone: string;
          default_focus_minutes: number;
          default_short_break_minutes: number;
          default_long_break_minutes: number;
          timer_sound_enabled: boolean;
          timer_sound_volume: number;
          reduced_motion: "system" | "on" | "off";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: "system" | "light" | "dark";
          timezone?: string;
          default_focus_minutes?: number;
          default_short_break_minutes?: number;
          default_long_break_minutes?: number;
          timer_sound_enabled?: boolean;
          timer_sound_volume?: number;
          reduced_motion?: "system" | "on" | "off";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          theme?: "system" | "light" | "dark";
          timezone?: string;
          default_focus_minutes?: number;
          default_short_break_minutes?: number;
          default_long_break_minutes?: number;
          timer_sound_enabled?: boolean;
          timer_sound_volume?: number;
          reduced_motion?: "system" | "on" | "off";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: Record<string, never>;
  };
};
