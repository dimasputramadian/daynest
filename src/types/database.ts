export type AppRole = "user" | "admin";

/** In-app notification kinds (matches in_app_notifications.kind check constraint). */
export type InAppNotificationKind = "task_deadline" | "feedback_new";

/** Colors allowed for task categories (matches `public.category_color` enum). */
export type CategoryColor =
  | "forest-green"
  | "olive-leaf"
  | "warm-paper"
  | "soft-moss"
  | "terracotta"
  | "morning-sun";

/** Task lifecycle statuses (matches `tasks_status_valid` check constraint). */
export type TaskStatus = "pending" | "in_progress" | "completed";

/** Focus mode (matches focus_sessions.mode). */
export type FocusMode = "pomodoro" | "custom" | "stopwatch";
/** Focus session type (matches focus_sessions.session_type). */
export type SessionType = "focus" | "short_break" | "long_break";
/** Focus session status (matches focus_sessions.status). */
export type FocusSessionStatus = "active" | "paused" | "completed" | "stopped" | "skipped" | "cancelled";

/** Journal entry type (matches journal_entries.entry_type). */
export type JournalEntryType = "free_journal" | "morning_reflection" | "evening_reflection" | "brain_dump";

/** Task priority, optional (matches `tasks_priority_valid` check constraint). */
export type TaskPriority = "P1" | "P2" | "P3" | "P4";

export type ThemePreference = "system" | "light" | "dark";
export type ReducedMotionPreference = "system" | "on" | "off";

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
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          role?: AppRole;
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
          theme: ThemePreference;
          timezone: string;
          default_focus_minutes: number;
          default_short_break_minutes: number;
          default_long_break_minutes: number;
          timer_sound_enabled: boolean;
          timer_sound_volume: number;
          reduced_motion: ReducedMotionPreference;
          push_deadline_reminders: boolean;
          push_daily_planning: boolean;
          daily_planning_reminder_time: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: ThemePreference;
          timezone?: string;
          default_focus_minutes?: number;
          default_short_break_minutes?: number;
          default_long_break_minutes?: number;
          timer_sound_enabled?: boolean;
          timer_sound_volume?: number;
          reduced_motion?: ReducedMotionPreference;
          push_deadline_reminders?: boolean;
          push_daily_planning?: boolean;
          daily_planning_reminder_time?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          theme?: ThemePreference;
          timezone?: string;
          default_focus_minutes?: number;
          default_short_break_minutes?: number;
          default_long_break_minutes?: number;
          timer_sound_enabled?: boolean;
          timer_sound_volume?: number;
          reduced_motion?: ReducedMotionPreference;
          push_deadline_reminders?: boolean;
          push_daily_planning?: boolean;
          daily_planning_reminder_time?: string;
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
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          expiration_time: string | null;
          created_at: string;
          updated_at: string;
          last_seen_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          expiration_time?: string | null;
          created_at?: string;
          updated_at?: string;
          last_seen_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth?: string;
          user_agent?: string | null;
          expiration_time?: string | null;
          updated_at?: string;
          last_seen_at?: string;
        };
        Relationships: [
          { foreignKeyName: "push_subscriptions_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      notification_deliveries: {
        Row: {
          id: string;
          user_id: string;
          kind: "task_deadline" | "daily_planning" | "test_notification";
          dedupe_key: string;
          task_id: string | null;
          subscription_id: string;
          occurrence_at: string | null;
          status: "pending" | "sent" | "failed";
          status_code: number | null;
          error_code: string | null;
          attempts: number;
          max_attempts: number;
          retryable: boolean;
          next_retry_at: string | null;
          last_attempt_at: string | null;
          created_at: string;
          sent_at: string | null;
          browser_received_at: string | null;
          notification_displayed_at: string | null;
          notification_display_error: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: "task_deadline" | "daily_planning" | "test_notification";
          dedupe_key: string;
          task_id?: string | null;
          subscription_id: string;
          occurrence_at?: string | null;
          status?: "pending" | "sent" | "failed";
          status_code?: number | null;
          error_code?: string | null;
          attempts?: number;
          max_attempts?: number;
          retryable?: boolean;
          next_retry_at?: string | null;
          last_attempt_at?: string | null;
          created_at?: string;
          sent_at?: string | null;
          browser_received_at?: string | null;
          notification_displayed_at?: string | null;
          notification_display_error?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: "task_deadline" | "daily_planning" | "test_notification";
          dedupe_key?: string;
          task_id?: string | null;
          subscription_id?: string;
          occurrence_at?: string | null;
          status?: "pending" | "sent" | "failed";
          status_code?: number | null;
          error_code?: string | null;
          attempts?: number;
          max_attempts?: number;
          retryable?: boolean;
          next_retry_at?: string | null;
          last_attempt_at?: string | null;
          sent_at?: string | null;
          browser_received_at?: string | null;
          notification_displayed_at?: string | null;
          notification_display_error?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: CategoryColor;
          icon: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: CategoryColor;
          icon?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: CategoryColor;
          icon?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          category_id: string | null;
          title: string;
          description: string | null;
          status: TaskStatus;
          priority: TaskPriority | null;
          planned_date: string | null;
          due_date: string | null;
          due_time: string | null;
          estimated_duration_minutes: number | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id?: string | null;
          title: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: TaskPriority | null;
          planned_date?: string | null;
          due_date?: string | null;
          due_time?: string | null;
          estimated_duration_minutes?: number | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          title?: string;
          description?: string | null;
          status?: TaskStatus;
          priority?: TaskPriority | null;
          planned_date?: string | null;
          due_date?: string | null;
          due_time?: string | null;
          estimated_duration_minutes?: number | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      subtasks: {
        Row: {
          id: string;
          task_id: string;
          title: string;
          is_completed: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          title: string;
          is_completed?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          title?: string;
          is_completed?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subtasks_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      daily_plans: {
        Row: {
          id: string;
          user_id: string;
          plan_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_date?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "daily_plans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          content: string;
          entry_date: string;
          entry_type: JournalEntryType;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string | null;
          content: string;
          entry_date?: string;
          entry_type?: JournalEntryType;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string | null;
          content?: string;
          entry_date?: string;
          entry_type?: JournalEntryType;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journal_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      focus_sessions: {
        Row: {
          id: string;
          user_id: string;
          task_id: string | null;
          task_title: string | null;
          mode: FocusMode;
          session_type: SessionType;
          planned_duration_seconds: number | null;
          actual_duration_seconds: number;
          started_at: string;
          ended_at: string | null;
          status: FocusSessionStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          task_id?: string | null;
          task_title?: string | null;
          mode: FocusMode;
          session_type?: SessionType;
          planned_duration_seconds?: number | null;
          actual_duration_seconds?: number;
          started_at: string;
          ended_at?: string | null;
          status?: FocusSessionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          task_id?: string | null;
          task_title?: string | null;
          mode?: FocusMode;
          session_type?: SessionType;
          planned_duration_seconds?: number | null;
          actual_duration_seconds?: number;
          started_at?: string;
          ended_at?: string | null;
          status?: FocusSessionStatus;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "focus_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "focus_sessions_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      daily_plan_items: {
        Row: {
          id: string;
          daily_plan_id: string;
          task_id: string;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daily_plan_id: string;
          task_id: string;
          position: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daily_plan_id?: string;
          task_id?: string;
          position?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "daily_plan_items_daily_plan_id_fkey";
            columns: ["daily_plan_id"];
            isOneToOne: false;
            referencedRelation: "daily_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "daily_plan_items_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      in_app_notifications: {
        Row: {
          id: string;
          user_id: string;
          kind: InAppNotificationKind;
          title: string;
          message: string;
          url: string;
          entity_id: string;
          dedupe_key: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: InAppNotificationKind;
          title: string;
          message: string;
          url: string;
          entity_id: string;
          dedupe_key: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: InAppNotificationKind;
          title?: string;
          message?: string;
          url?: string;
          entity_id?: string;
          dedupe_key?: string;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "in_app_notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"]; },
        ];
      };
      feedback: {
        Row: {
          id: string;
          user_id: string;
          rating: number | null;
          category: string;
          message: string;
          status: string;
          admin_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          rating?: number | null;
          category?: string;
          message: string;
          status?: string;
          admin_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          rating?: number | null;
          category?: string;
          message?: string;
          status?: string;
          admin_note?: string | null;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: "feedback_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"]; },
        ];
      };
      analytics_events: {
        Row: {
          id: string;
          event_id: string;
          event_name: string;
          occurred_at: string;
          route: string | null;
          feature: string | null;
          device_category: string | null;
          user_id: string | null;
          is_guest: boolean;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      audit_logs: {
        Row: { id: string; admin_user_id: string | null; action: string; target_type: string; target_id: string | null; metadata: Record<string, unknown>; created_at: string; };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      record_analytics_event: {
        Args: { p_event_name: string; p_event_id: string; p_occurred_at?: string; p_route?: string | null; p_feature?: string | null; p_device_category?: string | null; p_metadata?: Record<string, unknown>; p_user_id?: string | null; p_rate_key?: string | null };
        Returns: undefined;
      };
      record_guest_analytics_event: {
        Args: { p_event_name: string; p_event_id: string; p_occurred_at?: string; p_route?: string | null; p_feature?: string | null; p_device_category?: string | null; p_rate_key?: string | null };
        Returns: undefined;
      };
      update_feedback_status: { Args: { p_feedback_id: string; p_status: string; p_admin_note?: string | null }; Returns: undefined; };
      admin_list_users: {
        Args: { p_search?: string | null; p_limit?: number; p_offset?: number; p_sort?: string };
        Returns: Array<{ id: string; display_name: string | null; email: string | null; role: AppRole; created_at: string; last_sign_in_at: string | null; email_confirmed_at: string | null; total_count: number }>;
      };
      admin_overview: { Args: { p_from: string; p_to: string }; Returns: Record<string, number | null>; };
      admin_traffic: { Args: { p_from: string; p_to: string; p_tz?: string }; Returns: Record<string, unknown>; };
      admin_feature_usage: { Args: { p_from: string; p_to: string }; Returns: Record<string, unknown>; };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      reorder_daily_plan_items: {
        Args: { p_daily_plan_id: string; p_ordered_task_ids: string[] };
        Returns: undefined;
      };
      add_daily_plan_task: {
        Args: { p_plan_date: string; p_task_id: string };
        Returns: string;
      };
      remove_daily_plan_task: {
        Args: { p_plan_date: string; p_task_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: AppRole;
      category_color: CategoryColor;
    };
    CompositeTypes: Record<string, never>;
  };
};
