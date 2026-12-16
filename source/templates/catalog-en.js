import {en} from './locale.js'

// These are display copies. The original profiles remain the source for JSON exports.
const styles={
  facet:{
    name:'Facet',
    description:'Japanese model-kit styling with flared shoulders, layered armor and a planted stance. The head, chest, shoulders and feet stay distinct at thumbnail size.',
    silhouette:'Flare the shoulder plates and leave space between the forearms and torso. Divide the leg armor at the joints, with strong facets on the outer faces. Set the thick soles flat, toes turned slightly out.',
    face:'Project the brow over a shallow sensor slot. Separate the cheek plates from the jaw. Choose angled twin lenses, an offset optic or a horizontal scanner to suit the mission. A smooth helmet arc can set off the sharp brow and give the head a distinctive outline.',
    armor:'Bring the chest plate forward and segment the waist. Give the thick forearm and shin guards crisp chamfers. Expose recessed dark joints at the shoulders, elbows, hips, knees and ankles. Separate the toe cap, instep and sole.',
    finish:'Use a satin molded finish with clean bevels and seams that follow the parts. Keep fasteners sparse, ambient shadows soft and light sources functional.',
    avoid:'A spherical face window with vertical dot eyes, inflated limbs, sneaker shapes, glossy vinyl or another machine’s aerials, markings or palette.'
  },
  streamline:{
    name:'Streamline',
    description:'A light exploration mecha with a teardrop hull and continuous curves. A sweeping profile gives way to clearly defined functional areas in the front view.',
    silhouette:'Use an oval crown, close-fitting shoulders and tapered forearms and shins. Keep the center of mass low, the feet near shoulder width and the silhouette flowing in the direction of travel.',
    face:'Wrap a dark optical band around the helmet, arranging sensors along the curve. Enclose the lower face in a smooth protective shell.',
    armor:'Join broad curved shells at service hatches and moving joints. Recess the shoulders into the chest, blend the instep into the toe and stow equipment along the back.',
    finish:'Pair pearlescent satin shells with dark flexible seals. Run narrow highlights along the curves. Mark hatches and connectors with small bands of color.',
    avoid:'Flared boxy shoulders, dense panel lines, pointed brows, excessive exposed framework or vertical dot eyes.'
  },
  glaze:{
    name:'Glaze',
    description:'The rounded shoulders and flared foot ring of a lidded porcelain jar inspire the silhouette. Warm brass joints break up broad fields of white glaze.',
    silhouette:'Shape the crown like a shallow lid. Let the shoulders fall in an arc, tapering the chest and abdomen toward the waist. Swell the forearms and shins in the middle. Give the low, flat feet a gently flared rim.',
    face:'Set a single dark teal lens in a round, porcelain-rimmed opening like a moon gate. Convey expression through the direction of the lens and a pinpoint of pale cyan light. Leave the cheeks plain.',
    armor:'Seat the chest shell over the abdominal plate like a lid with a fine seam. Expose brass bushings at the shoulders, elbows, hips and knees. Cut semicircular openings on either side of each pivot for clearance.',
    finish:'Give the white glaze long, soft highlights and a faint blue-green tint where it pools. Use satin brass bushings with polished edges. An optional cobalt ring at the collar or cuff leaves the rest of the porcelain plain.',
    avoid:'Square flared shoulders, sharp facets, dense engraving, flat plastic white, heavy gilding, all-over patterns, imitation cracks or human features.'
  },
  qingfeng:{
    name:'Qingfeng',
    description:'Brushed teal titanium and overlapping armor echo a warrior’s cross-collared robe. Sharp silver edges meet the flowing curves of the hem.',
    silhouette:'Sweep the crest back, spread the shoulder guards slightly and narrow the waist below a broad chest. Long side skirts rise behind the hips, leaving clear space between the arms and torso.',
    face:'A low brow shields two narrow ice-blue optics and extends into fins beside the ears. Layer the silver-gray mask above a tapered jaw.',
    armor:'Overlap the chest plates diagonally. Reveal a dark teal lining under twin shoulder layers and segmented skirts. Connect brass bushings with graphite links and turn the toes slightly upward.',
    finish:'Use satin brushed teal titanium with bright silver bevels, deep teal shadows and small brass accents. A shallow landscape engraving or a jade pendant on a knotted cord can signal identity.',
    avoid:'Glazed ceramics, solid jade surfaces, brittle shell edges, a round cap with a finial, a single eye, an exposed human face, dense gold decoration or heavy square shoulders.'
  },
  cangxiang:{
    name:'Cangxiang',
    description:'Hide the face of a deity from Chinese myth in the structure of a futuristic mecha. From afar it looks like an ancient vessel. Up close it meets your gaze. A flash of vermilion appears as it moves.',
    silhouette:'Choose one action from a myth. Let the structure that performs it define the outline. Borrow the form of an ancient object and leave an opening to the sky. Omit the separate head and neck. Use only the limbs the role needs. The silhouette should suggest the next move.',
    face:'Make a load-bearing beam the brow. Recess two warm white lenses below it. Bring the main plates together into a nose ridge above a moving seam that suggests a mouth. Turn the whole assembly to shift the gaze. Give every feature a mechanical purpose.',
    armor:'Build a square exterior around round mechanisms. Broad facets suggest cast bronze. Openings reveal pivots, short links and overlapping slides. Highlight one moving assembly per machine. Set its pivot, clearance and travel before placing seams.',
    finish:'Use near-black teal satin metal with worn bronze at the pivots and edges. Paint the inner faces of moving plates vermilion so the closed machine is nearly black and opening it reveals red. Light only the eyes and leave large surfaces plain.',
    avoid:'A separate human head, crest or aerials, a complete mask on the chest, antique reliefs, repeated cloud motifs, gold outlines, floating halos, glowing seams or decorative grooves.'
  },
  aureon:{
    name:'Aureon',
    description:'A blank white mask and two crossing orbital rails define the silhouette. Up close, ceramic plates, a titanium frame and gold pivot mounts stand apart. Light and dark reverse during eclipse overload.',
    silhouette:'Tilt two elliptical rails at different angles around the chest and shoulders. Stagger the arcs in profile and leave room around the face, arms and waist in front view. Taper the limbs toward the joints with broad facets. Choose proportions to suit the mission.',
    face:'Close the mask along a fine central seam of gold. Opening it reveals recessed concentric rings of light like an astrolabe, with blue and gold wedges at the temples. Choose a curved or sharply faceted helmet and keep its outline consistent in all three views.',
    armor:'Mount two substantial crossing rails on a gimbal extending from the spine. Show slots, carriages and docking points. When deployed, the rail segments form a broken corona behind the machine. Use thin shell panels with the frame exposed at pivots.',
    finish:'Use matte cool-white phase-change ceramic over a dark titanium frame with champagne-gold pivots and a few cyan crystals. During eclipse overload the ceramic turns light-absorbing black. Open seams reveal white-gold and cyan veins like luminous kintsugi. Show one state per sheet.',
    avoid:'V-shaped forehead aerials, human eyes and chin, aircraft wings, feathers, unsupported halos, large red, blue and yellow blocks, an overall red cast or gold on every edge.'
  }
}
const worlds={
  aureon:{
    name:'Age of Aureon',
    era:'Orbital Era · O.E. 0214',
    theme:'When the future is calculated, who still has a choice?',
    premise:'Three orbital commonwealths share the Laplace Network. Before the colonists can even gather, it has calculated their odds of victory. The commonwealths deploy their mecha accordingly, making each prediction come true.\nIn an orbital clash where no one was expected to survive, the first Aureons broke their seals. For the first time, the command display flickered from 0.0000% to ERR // UNPREDICTABLE.',
    rules:'Deep-space mining creates stasis fields that rapidly slow objects moving at high speed in straight lines. Humanoid mecha shift their weight through their torsos and limbs to sustain a resonant slip bubble. When two Aureons resonate, both pilots see overlapping images of several possible futures three seconds ahead.',
    factions:'The three commonwealths field mass-produced mecha with a single ring. The network can predict their movements. An independent group equips its custom Aureons with zero-point resonance cores. Once the seals open, prediction fails and the pilot’s instincts decide the next move.',
    design:'Start with the faction and mission. Show how the machine shifts its weight in a stasis field. A standard ring follows a fixed path. An Aureon can unfold its two rails in segments. Choose a moment when the shoulders, waist and rails reveal what will happen next.',
    example:'AUREON-01 · SOLSTICE\nHeight to crown 18.4 m, rising to 21.2 m with the rails deployed. Sundial, a first-generation zero-point resonance core, powers the twin rails. During eclipse overload the cool white ceramic turns black and the rails open into a broken corona. The curved blank mask and the angular faceplate remain competing concepts.'
  }
}
function display(profile,catalog){
  return en&&profile&&Object.hasOwn(catalog,profile.id)?{...profile,...catalog[profile.id]}:profile
}
export const displayStyle=profile=>display(profile,styles)
export const displayWorld=profile=>display(profile,worlds)

// A copied preset should retain its preview after the UI language changes.
export const presetFinishMatches=(profile,finish)=>profile.finish===finish||
  (Object.hasOwn(styles,profile.id)&&styles[profile.id].finish===finish)
