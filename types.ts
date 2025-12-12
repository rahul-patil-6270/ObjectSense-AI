export interface MaterialComposition {
  estimate: string;
  confidence: 'High' | 'Medium' | 'Low';
  reasoning: string;
}

export interface Approximate3DShape {
  shape: 'Box' | 'Cylinder' | 'Sphere' | 'Cone' | 'Capsule';
  dimensions_ratio: { x: number; y: number; z: number };
  position_offset?: { x: number; y: number; z: number }; // New: for compound objects
  rotation_euler?: { x: number; y: number; z: number }; // New: degrees
  color_hex: string;
  metalness?: number;
  roughness?: number;
}

export interface Compound3DResult {
  object_name: string;
  parts: Approximate3DShape[];
  description: string;
}

export interface ScanResult {
  object_identified: string;
  what_is_it: string;
  all_purposes: string[];
  material_composition: MaterialComposition;
  how_to_confirm_material: string[];
  scientific_background: string;
  real_life_use_cases: string[];
  creative_uses: string[];
  safety_precautions: string[];
  student_summary: string;
  engineering_detailed_explanation: string;
  roadmap_for_user_task?: string | string[];
  approximate_3d_shape?: Approximate3DShape; // Legacy single shape
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string;
  timestamp: number;
}