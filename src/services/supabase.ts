import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://azmieuvypqgizvvcsiwq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6bWlldXZ5cHFnaXp2dmNzaXdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI4Mjg3NTQsImV4cCI6MjEwODQwNDc1NH0.e1InRllvkiOU2dHtQX9xVsioWzAfNIuwNYn1g8jNeUY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);