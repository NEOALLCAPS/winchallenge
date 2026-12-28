import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = "https://hxvzraptavkkwfygpiye.supabase.co";
const supabasePublishableKey = "sb_publishable_Mvzlw1TB7NIevKaBC9Aglg_pDjioaJR";

export const supabase = createClient(supabaseUrl, supabasePublishableKey);