import { MissionDefinition } from '../../types/game';

export const INITIAL_MISSIONS: MissionDefinition[] = [
  {
    id: 'mission_01_arrival',
    number: '01',
    title: 'Vice Bay Horizon',
    category: 'Character Story',
    cityId: 'vice_bay',
    district: 'Ocean Drive Promenade',
    summary:
      'Phoenix Carter arrives in Vice Bay to meet Celeste Morgan at the Apex Luxury Showroom, test-drive the Valkyrie GT along Ocean Drive, and coordinate the signal relay at the Marina Pier.',
    playableCharacters: ['phoenix', 'celeste'],
    rewardCredits: 15000,
    rewardReputation: 250,
    unlocksBuildingId: 'bldg_aethelgard_tower',
    triggerLocation: { x: -4.2, y: 0, z: 9.5 },
    steps: [
      {
        id: 'step_1_showroom',
        title: 'Enter the Apex Luxury Showroom',
        description:
          'Walk across Ocean Drive to the illuminated entrance of the Apex Luxury Showroom (East Block) to inspect the interior lounge.',
        targetPos: { x: 18, y: 0, z: -20 },
        radius: 5.5,
        requiredCharacter: 'phoenix',
        dialogue: [
          {
            speaker: 'Phoenix Carter',
            line: 'Made it to Vice Bay. Let us check inside the Apex Showroom before we hit the coast.',
          },
          {
            speaker: 'Celeste Morgan',
            line: 'Phoenix, I am waiting near Bayview Park once you check out the Valkyrie GT out front.',
          },
        ],
      },
      {
        id: 'step_2_drive_park',
        title: 'Drive the Supercar to Bayview Park',
        description:
          'Enter the Aethelgard Valkyrie GT parked on Ocean Drive (press E or tap Enter Vehicle) and drive south to meet Celeste Morgan at Bayview Sunset Park.',
        targetPos: { x: 15, y: 0, z: 18 },
        radius: 8.5,
        requiredCharacter: 'phoenix',
        requiresVehicle: true,
        dialogue: [
          {
            speaker: 'Phoenix Carter',
            line: 'Twin-turbo V8 online. Taking Ocean Drive south toward Bayview Park.',
          },
        ],
      },
      {
        id: 'step_3_celeste_pier',
        title: 'Celeste Morgan: Calibrate the Marina Pier Relay',
        description:
          'Cinematic Handover: As Celeste Morgan, sprint east across the wooden Marina Pier overlooking the Vice Bay oceanfront to calibrate the coastal telemetry beacon.',
        targetPos: { x: 78, y: 0.35, z: 0 },
        radius: 6.0,
        requiredCharacter: 'celeste',
        dialogue: [
          {
            speaker: 'Celeste Morgan',
            line: 'Leave the car keys with me, Phoenix—I have the encrypted keycard for the Marina Pier terminal.',
          },
          {
            speaker: 'Phoenix Carter',
            line: 'All yours, Celeste. I will watch the boulevard while you sync the pier beacon.',
          },
        ],
      },
      {
        id: 'step_4_phoenix_bridge',
        title: 'Phoenix Carter: Reach the I-95 North Causeway Outlook',
        description:
          'Control returns to Phoenix Carter. Drive or sprint north along Ocean Drive to the I-95 Intercity Bridge checkpoint connecting Vice Bay to Metrovale.',
        targetPos: { x: 0, y: 0, z: -68 },
        radius: 9.0,
        requiredCharacter: 'phoenix',
        dialogue: [
          {
            speaker: 'Celeste Morgan',
            line: 'Signal locked! We have full satellite visibility across Vice Bay and the Metrovale bridge.',
          },
          {
            speaker: 'Phoenix Carter',
            line: 'Heading to the North Causeway outlook now to wrap up our recon.',
          },
        ],
      },
    ],
  },
  {
    id: 'mission_02_grand_tour',
    number: '02',
    title: 'Coastal Velocity Trial',
    category: 'Vehicle Collection',
    cityId: 'vice_bay',
    district: 'Aethelgard Financial Plaza',
    summary:
      'Test the top-end speed and suspension of Phoenix Carter’s GT sports car through the Financial Plaza and South Harbour Trade loop. Unlocks the Grand Vice Bay Hotel VIP Lounge.',
    playableCharacters: ['phoenix'],
    rewardCredits: 22000,
    rewardReputation: 400,
    unlocksBuildingId: 'bldg_palm_hotel',
    triggerLocation: { x: 9.5, y: 0, z: -10 },
    steps: [
      {
        id: 'm2_s1',
        title: 'Launch at the South Harbour Intersection',
        description: 'Drive to the South Harbour Trade Center junction on Ocean Drive.',
        targetPos: { x: 0, y: 0, z: 52 },
        radius: 9.0,
        requiredCharacter: 'phoenix',
        requiresVehicle: true,
        dialogue: [
          {
            speaker: 'Control',
            line: 'Telemetry armed. Bring the GT sports car to the South Harbour marker.',
          },
        ],
      },
      {
        id: 'm2_s2',
        title: 'Sprint to the West Galleria Avenue',
        description: 'Accelerate through the cross-boulevard to the Grand Vice Bay Hotel plaza.',
        targetPos: { x: -38, y: 0, z: 0 },
        radius: 9.0,
        requiredCharacter: 'phoenix',
        requiresVehicle: true,
      },
      {
        id: 'm2_s3',
        title: 'Finish at the Beachfront Boardwalk Overlook',
        description: 'Bring the vehicle safely to the Oceanfront Promenade overlook.',
        targetPos: { x: 44, y: 0, z: -2 },
        radius: 9.0,
        requiredCharacter: 'phoenix',
        requiresVehicle: true,
        dialogue: [
          {
            speaker: 'Phoenix Carter',
            line: 'Clean run through the district. Suspension handled those corners effortlessly.',
          },
        ],
      },
    ],
  },
  {
    id: 'mission_03_joint_recon',
    number: '03',
    title: 'Twin Shadows Over Vice Bay',
    category: 'Landmark Discovery',
    cityId: 'vice_bay',
    district: 'Vice Bay Beach & Marina Pier',
    summary:
      'A joint operation featuring both Phoenix Carter and Celeste Morgan investigating the Horizon Media data drop and beachfront promenade. Unlocks Horizon Media HQ.',
    playableCharacters: ['phoenix', 'celeste'],
    rewardCredits: 30000,
    rewardReputation: 600,
    unlocksBuildingId: 'bldg_horizon_media',
    triggerLocation: { x: -9.5, y: 0, z: 16 },
    steps: [
      {
        id: 'm3_s1',
        title: 'Phoenix Carter: Secure the Horizon Media Plaza',
        description: 'Travel to the North Horizon Media skyscraper entrance.',
        targetPos: { x: -12, y: 0, z: -55 },
        radius: 7.5,
        requiredCharacter: 'phoenix',
        dialogue: [
          {
            speaker: 'Phoenix Carter',
            line: 'Checking the north tower perimeter. Celeste, get ready at the beachfront.',
          },
        ],
      },
      {
        id: 'm3_s2',
        title: 'Celeste Morgan: Intercept the Beachfront Courier',
        description: 'As Celeste Morgan, walk down to the sandy Vice Bay coastline near the lifeguard palm grove.',
        targetPos: { x: 54, y: -0.1, z: 26 },
        radius: 7.5,
        requiredCharacter: 'celeste',
        dialogue: [
          {
            speaker: 'Celeste Morgan',
            line: 'On the beach now. I see the courier near the shoreline palms.',
          },
        ],
      },
      {
        id: 'm3_s3',
        title: 'Phoenix Carter: Regroup at Central Ocean Drive',
        description: 'Return control to Phoenix Carter and meet Celeste Morgan at the Central Plaza intersection.',
        targetPos: { x: 0, y: 0, z: 0 },
        radius: 8.0,
        requiredCharacter: 'phoenix',
        dialogue: [
          {
            speaker: 'Phoenix Carter',
            line: 'Package secured. Next stop after Vice Bay: the highway to Metrovale.',
          },
        ],
      },
    ],
  },
];
