import { createClient } from '@supabase/supabase-js';

const projectUrl = process.env.REACT_APP_SUPABASE_URL;
const publicKey = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY;

export default projectUrl && publicKey ? createClient(projectUrl, publicKey) : null;
