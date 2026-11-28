
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "batches": {
                  Row: {
                    "capacity": number,"course_id": string,"created_at": string,"ends_on": string | null,"id": string,"mode": Database["public"]['Enums']["learning_mode"],"name": string,"starts_on": string | null,"status": Database["public"]['Enums']["batch_status"],"teacher_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": number,"course_id": string,"created_at"?: string,"ends_on"?: string | null,"id"?: string,"mode": Database["public"]['Enums']["learning_mode"],"name": string,"starts_on"?: string | null,"status"?: Database["public"]['Enums']["batch_status"],"teacher_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "capacity"?: number,"course_id"?: string,"created_at"?: string,"ends_on"?: string | null,"id"?: string,"mode"?: Database["public"]['Enums']["learning_mode"],"name"?: string,"starts_on"?: string | null,"status"?: Database["public"]['Enums']["batch_status"],"teacher_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "batches_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "batches_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "teachers"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "class_slot_id": string,"created_at": string,"enquiry_id": string,"id": string,"status": Database["public"]['Enums']["booking_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_slot_id": string,"created_at"?: string,"enquiry_id": string,"id"?: string,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Update: {
                    "class_slot_id"?: string,"created_at"?: string,"enquiry_id"?: string,"id"?: string,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_class_slot_id_fkey"
      columns: ["class_slot_id"]
isOneToOne: false
      referencedRelation: "class_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "admin_enquiry_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    }
                  ]
                },"class_slots": {
                  Row: {
                    "batch_id": string,"capacity": number,"created_at": string,"ends_at": string,"id": string,"starts_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"capacity": number,"created_at"?: string,"ends_at": string,"id"?: string,"starts_at": string,"updated_at"?: string
                  }
                  Update: {
                    "batch_id"?: string,"capacity"?: number,"created_at"?: string,"ends_at"?: string,"id"?: string,"starts_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_slots_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"slug": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"slug": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"slug"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"enquiries": {
                  Row: {
                    "closed_reason": string | null,"consent_acknowledged_at": string | null,"consent_version": string | null,"course_id": string | null,"created_at": string,"created_by": string | null,"demo_at": string | null,"guardian_profile_id": string | null,"guest_contact_name": string | null,"guest_contact_phone": string | null,"guest_student_name": string | null,"id": string,"idempotency_hash": string | null,"lead_source": string | null,"message": string | null,"payload_hash": string | null,"preferred_mode": Database["public"]['Enums']["learning_mode"] | null,"requested_programme": string | null,"status": Database["public"]['Enums']["enquiry_status"],"status_changed_at": string | null,"status_changed_by": string | null,"student_id": string | null,"updated_at": string,"utm_campaign": string | null,"utm_medium": string | null,"utm_source": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_reason"?: string | null,"consent_acknowledged_at"?: string | null,"consent_version"?: string | null,"course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"demo_at"?: string | null,"guardian_profile_id"?: string | null,"guest_contact_name"?: string | null,"guest_contact_phone"?: string | null,"guest_student_name"?: string | null,"id"?: string,"idempotency_hash"?: string | null,"lead_source"?: string | null,"message"?: string | null,"payload_hash"?: string | null,"preferred_mode"?: Database["public"]['Enums']["learning_mode"] | null,"requested_programme"?: string | null,"status"?: Database["public"]['Enums']["enquiry_status"],"status_changed_at"?: string | null,"status_changed_by"?: string | null,"student_id"?: string | null,"updated_at"?: string,"utm_campaign"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"version"?: number
                  }
                  Update: {
                    "closed_reason"?: string | null,"consent_acknowledged_at"?: string | null,"consent_version"?: string | null,"course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"demo_at"?: string | null,"guardian_profile_id"?: string | null,"guest_contact_name"?: string | null,"guest_contact_phone"?: string | null,"guest_student_name"?: string | null,"id"?: string,"idempotency_hash"?: string | null,"lead_source"?: string | null,"message"?: string | null,"payload_hash"?: string | null,"preferred_mode"?: Database["public"]['Enums']["learning_mode"] | null,"requested_programme"?: string | null,"status"?: Database["public"]['Enums']["enquiry_status"],"status_changed_at"?: string | null,"status_changed_by"?: string | null,"student_id"?: string | null,"updated_at"?: string,"utm_campaign"?: string | null,"utm_medium"?: string | null,"utm_source"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiries_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_guardian_profile_id_fkey"
      columns: ["guardian_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_status_changed_by_fkey"
      columns: ["status_changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"enquiry_events": {
                  Row: {
                    "actor_profile_id": string | null,"created_at": string,"enquiry_id": string,"id": string,"new_status": Database["public"]['Enums']["enquiry_status"],"note": string | null,"previous_status": Database["public"]['Enums']["enquiry_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_profile_id"?: string | null,"created_at"?: string,"enquiry_id": string,"id"?: string,"new_status": Database["public"]['Enums']["enquiry_status"],"note"?: string | null,"previous_status": Database["public"]['Enums']["enquiry_status"]
                  }
                  Update: {
                    "actor_profile_id"?: string | null,"created_at"?: string,"enquiry_id"?: string,"id"?: string,"new_status"?: Database["public"]['Enums']["enquiry_status"],"note"?: string | null,"previous_status"?: Database["public"]['Enums']["enquiry_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiry_events_actor_profile_id_fkey"
      columns: ["actor_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_events_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "admin_enquiry_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_events_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    }
                  ]
                },"enquiry_followups": {
                  Row: {
                    "actor_profile_id": string | null,"completed_at": string | null,"created_at": string,"due_at": string | null,"enquiry_id": string,"id": string,"note": string,"outcome": string | null,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_profile_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"due_at"?: string | null,"enquiry_id": string,"id"?: string,"note": string,"outcome"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "actor_profile_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"due_at"?: string | null,"enquiry_id"?: string,"id"?: string,"note"?: string,"outcome"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiry_followups_actor_profile_id_fkey"
      columns: ["actor_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_followups_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "admin_enquiry_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_followups_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_followups_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"enquiry_submission_limits": {
                  Row: {
                    "attempt_count": number,"client_hash": string,"created_at": string,"updated_at": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_count": number,"client_hash": string,"created_at"?: string,"updated_at"?: string,"window_start": string
                  }
                  Update: {
                    "attempt_count"?: number,"client_hash"?: string,"created_at"?: string,"updated_at"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"enrollments": {
                  Row: {
                    "batch_id": string,"created_at": string,"enrolled_at": string | null,"id": string,"status": Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"created_at"?: string,"enrolled_at"?: string | null,"id"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "batch_id"?: string,"created_at"?: string,"enrolled_at"?: string | null,"id"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrollments_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"guardian_consents": {
                  Row: {
                    "consent": Database["public"]['Enums']["consent_type"],"created_at": string,"guardian_id": string,"id": string,"policy_version": string,"recorded_at": string,"revoked_at": string | null,"source": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent": Database["public"]['Enums']["consent_type"],"created_at"?: string,"guardian_id": string,"id"?: string,"policy_version": string,"recorded_at"?: string,"revoked_at"?: string | null,"source": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "consent"?: Database["public"]['Enums']["consent_type"],"created_at"?: string,"guardian_id"?: string,"id"?: string,"policy_version"?: string,"recorded_at"?: string,"revoked_at"?: string | null,"source"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardian_consents_student_id_guardian_id_fkey"
      columns: ["student_id","guardian_id"]
isOneToOne: false
      referencedRelation: "student_guardians"
      referencedColumns: ["student_id","guardian_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"phone": string | null,"role": Database["public"]['Enums']["account_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name": string,"id": string,"phone"?: string | null,"role"?: Database["public"]['Enums']["account_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["account_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"student_guardians": {
                  Row: {
                    "created_at": string,"guardian_id": string,"is_primary": boolean,"relationship": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"guardian_id": string,"is_primary"?: boolean,"relationship": string,"student_id": string
                  }
                  Update: {
                    "created_at"?: string,"guardian_id"?: string,"is_primary"?: boolean,"relationship"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_guardians_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"students": {
                  Row: {
                    "board": string | null,"created_at": string,"date_of_birth": string | null,"full_name": string,"grade": number | null,"id": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "board"?: string | null,"created_at"?: string,"date_of_birth"?: string | null,"full_name": string,"grade"?: number | null,"id"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "board"?: string | null,"created_at"?: string,"date_of_birth"?: string | null,"full_name"?: string,"grade"?: number | null,"id"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teachers": {
                  Row: {
                    "bio": string | null,"created_at": string,"display_name": string,"id": string,"is_active": boolean,"profile_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"created_at"?: string,"display_name": string,"id"?: string,"is_active"?: boolean,"profile_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"is_active"?: boolean,"profile_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teachers_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "admin_enquiry_list": {
                  Row: {
                    "closed_reason": string | null,"consent_acknowledged_at": string | null,"consent_version": string | null,"course_id": string | null,"created_at": string,"created_by": string | null,"demo_at": string | null,"guardian_phone": string | null,"guardian_profile_id": string | null,"guest_contact_name": string | null,"guest_contact_phone": string | null,"guest_student_name": string | null,"id": string,"idempotency_hash": string | null,"lead_source": string | null,"message": string | null,"payload_hash": string | null,"preferred_mode": Database["public"]['Enums']["learning_mode"] | null,"programme": string | null,"requested_programme": string | null,"status": Database["public"]['Enums']["enquiry_status"],"status_changed_at": string | null,"status_changed_by": string | null,"student_id": string | null,"student_name": string | null,"updated_at": string,"utm_campaign": string | null,"utm_medium": string | null,"utm_source": string | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "enquiries_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_guardian_profile_id_fkey"
      columns: ["guardian_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_status_changed_by_fkey"
      columns: ["status_changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_crm_summary":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"admin_transition_enquiry":
{ Args: { "p_closed_reason"?: string,"p_demo_at"?: string,"p_enquiry_id": string,"p_expected_version": number,"p_note"?: string,"p_to": Database["public"]['Enums']["enquiry_status"] }; Returns: Json
                           },
"submit_guest_enquiry":
{ Args: { "p_client_hash": string,"p_consent_version": string,"p_idempotency_hash": string,"p_lead_source": string,"p_mode": Database["public"]['Enums']["learning_mode"],"p_payload_hash": string,"p_phone": string,"p_programme": string,"p_student_name": string,"p_utm_campaign": string,"p_utm_medium": string,"p_utm_source": string }; Returns: Json
                           }
          }
          Enums: {
            "account_role": "guardian"|"student"|"teacher"|"admin","batch_status": "planned"|"open"|"in_progress"|"completed"|"cancelled","booking_status": "requested"|"confirmed"|"completed"|"cancelled"|"no_show","consent_type": "data_processing"|"admission"|"communications","enquiry_status": "new"|"contacted"|"qualified"|"closed"|"withdrawn"|"demo_scheduled"|"demo_attended"|"admitted"|"cancelled","enrollment_status": "applied"|"active"|"paused"|"completed"|"cancelled","learning_mode": "online"|"offline"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "account_role": ["guardian", "student", "teacher", "admin"],"batch_status": ["planned", "open", "in_progress", "completed", "cancelled"],"booking_status": ["requested", "confirmed", "completed", "cancelled", "no_show"],"consent_type": ["data_processing", "admission", "communications"],"enquiry_status": ["new", "contacted", "qualified", "closed", "withdrawn", "demo_scheduled", "demo_attended", "admitted", "cancelled"],"enrollment_status": ["applied", "active", "paused", "completed", "cancelled"],"learning_mode": ["online", "offline"]
          }
        }
} as const
