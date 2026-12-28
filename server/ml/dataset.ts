export type Label = 'REAL' | 'FAKE';

export interface LabeledArticle {
  id: number;
  text: string;
  label: Label;
  topic: string;
}

export interface SampleHeadline {
  id: string;
  label: string;
  topic: string;
  text: string;
}

/**
 * Balanced, domain-diverse training corpus (110 REAL + 110 FAKE = 220 articles)
 * spanning public health, science, climate, finance, policy, technology, and world news.
 */
export const TRAINING_CORPUS: LabeledArticle[] = [
  // REAL: Science & Space
  { id: 1, label: 'REAL', topic: 'Science', text: 'NASA engineers confirmed the spacecraft completed a scheduled orbital maneuver on Tuesday, adjusting its trajectory according to mission telemetry published by the Jet Propulsion Laboratory.' },
  { id: 2, label: 'REAL', topic: 'Science', text: 'Researchers at Cambridge University published a peer-reviewed study in Nature detailing a more durable lithium-iron battery electrolyte tested over 1,200 charge cycles.' },
  { id: 3, label: 'REAL', topic: 'Science', text: 'The European Space Agency reported that its solar observatory transmitted new high-resolution magnetic field measurements following a six-week calibration period.' },
  { id: 4, label: 'REAL', topic: 'Science', text: 'Marine biologists surveying the Pacific basin recorded stable coral recovery across three protected reef zones monitored between 2021 and 2025.' },
  { id: 5, label: 'REAL', topic: 'Science', text: 'An international team of astronomers verified the orbit of a rocky exoplanet located 41 light-years away using spectroscopic data from two ground-based observatories.' },
  { id: 6, label: 'REAL', topic: 'Science', text: 'Scientists at the National Renewable Energy Laboratory announced a 2.4 percent efficiency gain in perovskite-silicon tandem solar cells under standard test conditions.' },
  { id: 7, label: 'REAL', topic: 'Science', text: 'A geological survey released on Thursday found measurable groundwater recharge in parts of northern California after two consecutive winters of above-average snowfall.' },
  { id: 8, label: 'REAL', topic: 'Science', text: 'Physicists operating the Geneva particle collider concluded an eight-month proton run, collecting data to refine measurements of the Higgs boson decay rate.' },
  { id: 9, label: 'REAL', topic: 'Science', text: 'University researchers documented a 14 percent decline in agricultural nitrogen runoff along watershed corridors adopting seasonal cover crops.' },
  { id: 10, label: 'REAL', topic: 'Science', text: 'The World Meteorological Organization stated in its annual climate bulletin that global ocean heat content reached a measured high during the past fiscal reporting cycle.' },
  { id: 11, label: 'REAL', topic: 'Science', text: 'According to a report in the Astrophysical Journal, improved adaptive optics reduced atmospheric distortion by nearly half during deep-sky telescope observations.' },
  { id: 12, label: 'REAL', topic: 'Science', text: 'Archaeologists working with municipal authorities unearthed preserved ceramic vessels dating to the fourth century during preliminary transit excavation works.' },
  { id: 13, label: 'REAL', topic: 'Science', text: 'Materials scientists demonstrated a recyclable polymer coating designed to reduce friction in commercial wind turbine blades, with field trials scheduled for autumn.' },
  { id: 14, label: 'REAL', topic: 'Science', text: 'Oceanographers deploying autonomous buoys across the North Atlantic reported updated salinity profiles aimed at improving seasonal weather forecast models.' },
  { id: 15, label: 'REAL', topic: 'Science', text: 'The National Academy of Sciences issued recommendations urging expanded open-access data archives to improve reproducibility in computational biology studies.' },

  // REAL: Health & Medicine
  { id: 16, label: 'REAL', topic: 'Health', text: 'The World Health Organization released updated seasonal influenza guidelines based on surveillance data collected from 118 national reference laboratories.' },
  { id: 17, label: 'REAL', topic: 'Health', text: 'A phase three clinical trial involving 4,200 participants showed that a new blood pressure regimen lowered hospital readmission rates by 18 percent over twelve months.' },
  { id: 18, label: 'REAL', topic: 'Health', text: 'Public health officials urged parents to review routine childhood vaccination schedules before the academic term begins, citing updated pediatric clinic hours.' },
  { id: 19, label: 'REAL', topic: 'Health', text: 'Researchers at Johns Hopkins Hospital published longitudinal findings linking consistent sleep schedules to improved metabolic markers among middle-aged adults.' },
  { id: 20, label: 'REAL', topic: 'Health', text: 'The Food and Drug Administration approved a diagnostic screening kit capable of detecting common respiratory pathogens within 35 minutes at outpatient clinics.' },
  { id: 21, label: 'REAL', topic: 'Health', text: 'A multi-center review in the Lancet found that structured physical therapy produced outcomes comparable to minor surgical intervention for moderate knee injuries.' },
  { id: 22, label: 'REAL', topic: 'Health', text: 'Ministry of Health statistics indicated a 9 percent decline in smoking prevalence among adults aged 18 to 34 following expanded cessation support programs.' },
  { id: 23, label: 'REAL', topic: 'Health', text: 'Hospital administrators announced new electronic triage protocols designed to shorten emergency room wait times during peak winter admission weeks.' },
  { id: 24, label: 'REAL', topic: 'Health', text: 'Epidemiologists reported that early wastewater monitoring accurately signaled regional rises in seasonal viral infections two weeks before clinic visits peaked.' },
  { id: 25, label: 'REAL', topic: 'Health', text: 'According to a quarterly medical review, generic medication availability improved across community pharmacies after supply chain bottlenecks eased earlier this year.' },
  { id: 26, label: 'REAL', topic: 'Health', text: 'Cardiology researchers emphasized that preliminary results from dietary fiber studies remain observational and require larger randomized controlled trials.' },
  { id: 27, label: 'REAL', topic: 'Health', text: 'Health regulators recalled two specific batches of over-the-counter allergy tablets due to a labeling discrepancy discovered during routine quality assurance checks.' },
  { id: 28, label: 'REAL', topic: 'Health', text: 'The medical institute expanded telehealth subsidies for rural patients seeking follow-up consultations in oncology and endocrinology.' },
  { id: 29, label: 'REAL', topic: 'Health', text: 'A survey of 12,000 primary care physicians noted increased adoption of preventive mental health screening during annual physical examinations.' },
  { id: 30, label: 'REAL', topic: 'Health', text: 'Doctors at the regional children hospital published safety recommendations for preventing dehydration during prolonged summer heat advisories.' },

  // REAL: Economy & Finance
  { id: 31, label: 'REAL', topic: 'Economy', text: 'The central bank held its benchmark interest rate steady at 4.5 percent on Wednesday, citing moderating inflation data and stable employment figures.' },
  { id: 32, label: 'REAL', topic: 'Economy', text: 'Quarterly filings showed manufacturing output expanded by 1.2 percent compared with the prior quarter, driven largely by electrical equipment orders.' },
  { id: 33, label: 'REAL', topic: 'Economy', text: 'According to the Bureau of Labor Statistics, the national unemployment rate edged down to 3.9 percent as healthcare and logistics firms added 185,000 jobs.' },
  { id: 34, label: 'REAL', topic: 'Economy', text: 'Economists surveyed ahead of the monthly price index forecast a slight slowdown in energy and housing cost increases over the next two quarters.' },
  { id: 35, label: 'REAL', topic: 'Economy', text: 'The treasury department published its annual fiscal report outlining infrastructure spending allocations across rail modernization and regional water systems.' },
  { id: 36, label: 'REAL', topic: 'Economy', text: 'Small business lending rose modestly in the second quarter, with regional credit unions reporting lower default rates than projected last autumn.' },
  { id: 37, label: 'REAL', topic: 'Economy', text: 'Trade officials concluded a three-day bilateral forum focused on harmonizing customs inspection standards for agricultural exports.' },
  { id: 38, label: 'REAL', topic: 'Economy', text: 'Retail sales figures released Friday rose 0.6 percent month over month, beating conservative analyst estimates while remaining below the five-year average.' },
  { id: 39, label: 'REAL', topic: 'Economy', text: 'The securities regulator adopted updated disclosure rules requiring publicly traded corporations to standardize cybersecurity incident reporting timelines.' },
  { id: 40, label: 'REAL', topic: 'Economy', text: 'Commercial shipping rates along major container routes stabilized following increased vessel capacity and improved port turnaround times.' },
  { id: 41, label: 'REAL', topic: 'Economy', text: 'Municipal bond yields remained flat after the finance committee confirmed balanced operating budgets for the upcoming fiscal year.' },
  { id: 42, label: 'REAL', topic: 'Economy', text: 'Analysts noted that semiconductor capital expenditure is projected to rise gradually as fabrication plants expand domestic assembly lines.' },
  { id: 43, label: 'REAL', topic: 'Economy', text: 'An audit by the national accountability office identified potential administrative savings through consolidated cloud software procurement contracts.' },
  { id: 44, label: 'REAL', topic: 'Economy', text: 'Housing starts increased 3.1 percent in April according to census data, though multi-family apartment construction lagged single-family permits.' },
  { id: 45, label: 'REAL', topic: 'Economy', text: 'The export agency reported steady demand for industrial machinery and renewable power components from Southeast Asian trading partners.' },

  // REAL: Technology & Cybersecurity
  { id: 46, label: 'REAL', topic: 'Technology', text: 'Software maintainers released a security patch addressing a memory corruption vulnerability in an open-source networking library used by enterprise servers.' },
  { id: 47, label: 'REAL', topic: 'Technology', text: 'A parliamentary technology committee heard testimony from engineers and legal scholars on transparency requirements for automated hiring software.' },
  { id: 48, label: 'REAL', topic: 'Technology', text: 'Telecommunications regulators approved spectrum auctions intended to expand rural broadband coverage across underserved mountainous counties.' },
  { id: 49, label: 'REAL', topic: 'Technology', text: 'The standards institute published draft interoperability guidelines for electric vehicle fast-charging connectors and billing interfaces.' },
  { id: 50, label: 'REAL', topic: 'Technology', text: 'Cloud infrastructure providers announced regional data center investments aimed at meeting local data residency regulations and reducing network latency.' },
  { id: 51, label: 'REAL', topic: 'Technology', text: 'Cybersecurity analysts advised municipal utilities to enable multi-factor authentication after observing a rise in automated credential stuffing attempts.' },
  { id: 52, label: 'REAL', topic: 'Technology', text: 'University computer scientists released an open benchmark dataset to evaluate factual accuracy and citation reliability in language models.' },
  { id: 53, label: 'REAL', topic: 'Technology', text: 'Hardware manufacturers updated firmware tools to extend battery health monitoring and repairability documentation across commercial laptops.' },
  { id: 54, label: 'REAL', topic: 'Technology', text: 'Aviation authorities certified a software navigation update designed to reduce approach delays during low-visibility coastal fog conditions.' },
  { id: 55, label: 'REAL', topic: 'Technology', text: 'Engineers testing municipal traffic signal coordination reported a 11 percent reduction in average intersection idle times during evening rush hours.' },
  { id: 56, label: 'REAL', topic: 'Technology', text: 'A consortium of publishers and platforms adopted cryptographic content provenance metadata to help readers verify photo editing histories.' },
  { id: 57, label: 'REAL', topic: 'Technology', text: 'The data protection commission fined a marketing vendor following an investigation into improper retention of consumer location records.' },
  { id: 58, label: 'REAL', topic: 'Technology', text: 'Open-source consortium members announced funding for independent code audits covering widely deployed encryption packages.' },
  { id: 59, label: 'REAL', topic: 'Technology', text: 'Regional hospitals completed migration of archival diagnostic imaging records to encrypted redundant storage clusters ahead of schedule.' },
  { id: 60, label: 'REAL', topic: 'Technology', text: 'According to an industry compliance survey, 78 percent of mid-sized firms conducted formal incident response tabletop exercises during the past year.' },

  // REAL: Politics, Policy & Civic Affairs
  { id: 61, label: 'REAL', topic: 'Policy', text: 'Lawmakers voted 248 to 176 to pass the bipartisan water infrastructure bill, sending the measure to the upper chamber for committee review.' },
  { id: 62, label: 'REAL', topic: 'Policy', text: 'The city council unanimously approved zoning updates permitting mixed-use housing developments near three planned commuter rail stations.' },
  { id: 63, label: 'REAL', topic: 'Policy', text: 'Election officials completed routine logic and accuracy testing on ballot tabulators across all county precincts ahead of early voting.' },
  { id: 64, label: 'REAL', topic: 'Policy', text: 'The supreme court scheduled oral arguments for October in a dispute concerning federal administrative oversight of interstate pipeline permits.' },
  { id: 65, label: 'REAL', topic: 'Policy', text: 'Education department officials released revised curriculum frameworks expanding computer science and media literacy electives in public high schools.' },
  { id: 66, label: 'REAL', topic: 'Policy', text: 'A spokesperson for the foreign ministry confirmed that diplomatic envoys will meet in Vienna next week to discuss maritime shipping safety agreements.' },
  { id: 67, label: 'REAL', topic: 'Policy', text: 'Regional transit planners published an environmental impact assessment evaluating dedicated bus rapid transit lanes along the northern corridor.' },
  { id: 68, label: 'REAL', topic: 'Policy', text: 'The state governor signed legislation allocating grant funding for volunteer fire departments to replace aging communications radios.' },
  { id: 69, label: 'REAL', topic: 'Policy', text: 'Public library directors reported a 16 percent increase in digital audiobook borrowing and adult technology workshop attendance this year.' },
  { id: 70, label: 'REAL', topic: 'Policy', text: 'Municipal auditors presented quarterly road maintenance metrics showing 64 miles of resurfacing completed prior to winter weather restrictions.' },
  { id: 71, label: 'REAL', topic: 'Policy', text: 'The transport safety board issued three preliminary recommendations after inspecting automated crossing gates along a freight rail branch line.' },
  { id: 72, label: 'REAL', topic: 'Policy', text: 'Ambassadors representing twelve member nations signed a joint framework coordinating emergency humanitarian logistics and port inspections.' },
  { id: 73, label: 'REAL', topic: 'Policy', text: 'Consumer protection officials published guidance explaining updated cancellation terms for recurring digital subscription services.' },
  { id: 74, label: 'REAL', topic: 'Policy', text: 'City parks commissioners announced public comment sessions before finalizing designs for a stormwater retention meadow along the riverfront.' },
  { id: 75, label: 'REAL', topic: 'Policy', text: 'An independent oversight panel reviewed police body camera retention schedules and recommended standardized annual audit disclosures.' },

  // REAL: Environment, Energy & Climate
  { id: 76, label: 'REAL', topic: 'Environment', text: 'Grid operators reported that wind and solar installations supplied 34 percent of regional electricity demand during the second quarter of the year.' },
  { id: 77, label: 'REAL', topic: 'Environment', text: 'Forestry officials expanded controlled burn schedules in dry pine regions to reduce accumulated underbrush ahead of peak fire season.' },
  { id: 78, label: 'REAL', topic: 'Environment', text: 'Hydroelectric dam operators increased downstream flow releases following snowmelt projections updated by the river basin commission.' },
  { id: 79, label: 'REAL', topic: 'Environment', text: 'A municipal recycling audit showed cardboard and aluminum recovery rates rose after color-coded residential bin instructions were distributed.' },
  { id: 80, label: 'REAL', topic: 'Environment', text: 'Coastal engineers completed reinforcement work on two tidal seawalls designed to withstand storm surge scenarios modeled for the next fifty years.' },
  { id: 81, label: 'REAL', topic: 'Environment', text: 'Utility regulators approved a five-year grid storage program adding 400 megawatts of lithium battery capacity to stabilize evening peak demand.' },
  { id: 82, label: 'REAL', topic: 'Environment', text: 'Agricultural extension agents documented lower irrigation water usage on farms utilizing soil moisture sensors and drip lines.' },
  { id: 83, label: 'REAL', topic: 'Environment', text: 'Wildlife researchers tracking migratory shorebirds observed steady nesting counts along restored estuarine wetland reserves.' },
  { id: 84, label: 'REAL', topic: 'Environment', text: 'The environmental agency released annual air quality monitoring summaries indicating fewer ozone exceedance days in seven metropolitan areas.' },
  { id: 85, label: 'REAL', topic: 'Environment', text: 'Port authorities unveiled plans for shore-power electrical hookups allowing docked cargo vessels to turn off auxiliary diesel engines.' },

  // REAL: Education, Society & World
  { id: 86, label: 'REAL', topic: 'Education', text: 'Community college enrollment grew 4.2 percent this semester, led by certificate programs in industrial maintenance, nursing, and network administration.' },
  { id: 87, label: 'REAL', topic: 'Education', text: 'The university library digitized 18,000 archival newspapers and regional maps, making the historical collection searchable to the public.' },
  { id: 88, label: 'REAL', topic: 'Education', text: 'School board members voted to adjust morning bus routes to address driver shortages while keeping elementary arrival times unchanged.' },
  { id: 89, label: 'REAL', topic: 'World', text: 'Relief organizations delivered potable water filtration units and medical supplies to flood-affected provinces following road clearance operations.' },
  { id: 90, label: 'REAL', topic: 'World', text: 'Rail operators resumed passenger express service between two border cities after completing signaling upgrades and bridge load inspections.' },
  { id: 91, label: 'REAL', topic: 'World', text: 'National census officials published preliminary demographic tables showing continued urban population growth alongside modest gains in remote towns.' },
  { id: 92, label: 'REAL', topic: 'World', text: 'International aviation regulators met in Montreal to align fatigue management standards for long-haul commercial flight crews.' },
  { id: 93, label: 'REAL', topic: 'World', text: 'Trade ministry data showed grain exports met seasonal tonnage targets despite temporary delays caused by winter storms at northern ports.' },
  { id: 94, label: 'REAL', topic: 'World', text: 'City heritage officials allocated restoration grants to preserve historic masonry facades across twelve public civic buildings.' },
  { id: 95, label: 'REAL', topic: 'World', text: 'The meteorological service issued a coastal wind advisory warning small watercraft operators to remain in harbor until late Thursday.' },
  { id: 96, label: 'REAL', topic: 'World', text: 'Public works crews replaced aging cast-iron water mains along six downtown blocks to reduce pipe leaks and improve water pressure.' },
  { id: 97, label: 'REAL', topic: 'World', text: 'Museum curators announced an autumn exhibition examining early telegraph networks, cartography, and maritime weather forecasting.' },
  { id: 98, label: 'REAL', topic: 'World', text: 'A joint press release from both universities outlined faculty exchange fellowships focused on sustainable urban drainage engineering.' },
  { id: 99, label: 'REAL', topic: 'World', text: 'Regional airport authorities reported passenger volume returned to pre-2020 seasonal baselines during the July travel period.' },
  { id: 100, label: 'REAL', topic: 'World', text: 'National park rangers reopened two alpine trails after clearing rockfall debris and repairing timber footbridges.' },
  { id: 101, label: 'REAL', topic: 'Science', text: 'According to the Associated Press, satellite imaging confirmed minimal shoreline erosion along newly stabilized barrier islands.' },
  { id: 102, label: 'REAL', topic: 'Health', text: 'A hospital spokesperson confirmed that outpatient radiology scheduling systems resumed normal operations following planned weekend server maintenance.' },
  { id: 103, label: 'REAL', topic: 'Economy', text: 'Annual corporate proxy statements reviewed by Reuters showed increased shareholder proposals focused on supply chain transparency.' },
  { id: 104, label: 'REAL', topic: 'Technology', text: 'Researchers presented preliminary evaluation metrics comparing latency and accuracy across compact edge computing processors.' },
  { id: 105, label: 'REAL', topic: 'Policy', text: 'County planning staff released draft flood-plain maps for public inspection before final adoption by the zoning board.' },
  { id: 106, label: 'REAL', topic: 'Environment', text: 'Solar developers broke ground on a 120-megawatt photovoltaic project situated on reclaimed former quarry land.' },
  { id: 107, label: 'REAL', topic: 'Education', text: 'Faculty committees approved updates to undergraduate lab safety training aligned with national chemical handling guidelines.' },
  { id: 108, label: 'REAL', topic: 'World', text: 'Local emergency agencies conducted a scheduled coastal evacuation drill involving sirens, harbor patrols, and municipal shelters.' },
  { id: 109, label: 'REAL', topic: 'Economy', text: 'The department of commerce reported that household savings rates ticked upward slightly in the final quarter of the fiscal year.' },
  { id: 110, label: 'REAL', topic: 'Health', text: 'Clinical nutrition researchers summarized three years of survey data finding gradual reductions in added sugar intake among school lunches.' },

  // FAKE: Sensational Health & Miracle Cures
  { id: 111, label: 'FAKE', topic: 'Health', text: 'SHOCKING MIRACLE CURE! Drinking boiled lemon water mixed with baking soda cures every stage of cancer overnight and doctors hate that this secret is exposed!' },
  { id: 112, label: 'FAKE', topic: 'Health', text: 'BREAKING BOMBSHELL: Big Pharma caught suppressing a banned 100% proven herb that erases diabetes in 48 hours! Share before this post is deleted!' },
  { id: 113, label: 'FAKE', topic: 'Health', text: 'URGENT WARNING: Scientists admit tap water now contains mind-control microchips secretly funded by billionaires! Wake up and stop drinking immediately!' },
  { id: 114, label: 'FAKE', topic: 'Health', text: 'Mainstream media refuses to tell you this hidden truth: rubbing raw garlic on your wrists cures all viral infections instantly without medicine!' },
  { id: 115, label: 'FAKE', topic: 'Health', text: 'EXPOSED!! Leaked secret hospital memo proves every single vaccine contains tracking robots activated by cellular towers! Forward to everyone!' },
  { id: 116, label: 'FAKE', topic: 'Health', text: 'Unbelievable miracle trick doctors do not want you to know destroys belly fat and reverses aging 20 years overnight guaranteed!' },
  { id: 117, label: 'FAKE', topic: 'Health', text: 'Hospitals are secretly turning away healthy patients to hide the explosive scandal of fake lab tests! Must watch before censored!' },
  { id: 118, label: 'FAKE', topic: 'Health', text: 'A single teaspoon of salt and vinegar before bed completely cures heart disease forever according to an anonymous whistleblower!' },
  { id: 119, label: 'FAKE', topic: 'Health', text: 'BANNED HEALTH SECRET: Sleeping next to sliced onions pulls every deadly toxin straight out of your bloodstream by morning! Share now!' },
  { id: 120, label: 'FAKE', topic: 'Health', text: 'PANIC AS SECRET LAB EXPOSED! Global elites allegedly releasing engineered weather flu every winter to force endless pill subscriptions!' },
  { id: 121, label: 'FAKE', topic: 'Health', text: 'Doctors are FURIOUS after a mom accidentally discovered a cheap kitchen spice that eliminates high blood pressure in one day guaranteed!' },
  { id: 122, label: 'FAKE', topic: 'Health', text: 'Do NOT touch sunscreen again! Secret leaked document proves solar creams are a total hoax created by secret pharma syndicates!' },
  { id: 123, label: 'FAKE', topic: 'Health', text: 'SHOCKING PROOF: 5G radio waves boil human oxygen inside your lungs at night! Wrap your router in aluminum foil urgently!' },
  { id: 124, label: 'FAKE', topic: 'Health', text: 'This miraculous Himalayan crystal necklace blocks all viruses, cancer radiation, and stress hormones 100% scientifically proven by gurus!' },
  { id: 125, label: 'FAKE', topic: 'Health', text: 'BREAKING: Government secretly banning vitamins tomorrow morning to stop citizens from curing themselves naturally! Stock up right now!' },

  // FAKE: Science & Conspiracy Hoaxes
  { id: 126, label: 'FAKE', topic: 'Science', text: 'BOMBSHELL LEAK: NASA secretly admitted the moon landing was filmed in an underground desert bunker and the earth is actually flat!' },
  { id: 127, label: 'FAKE', topic: 'Science', text: 'Scientists PANIC after discovering the sun will turn completely dark for six full days next month! Share this urgent warning before it vanishes!' },
  { id: 128, label: 'FAKE', topic: 'Science', text: 'EXPOSED! Secret Antarctic alien pyramid transmitting shocking energy beams hidden by mainstream media cover up!' },
  { id: 129, label: 'FAKE', topic: 'Science', text: 'Gravity will disappear worldwide for five minutes on Tuesday morning due to a rare planetary alignment! Jump at noon and float!' },
  { id: 130, label: 'FAKE', topic: 'Science', text: 'UNBELIEVABLE: Anonymous whistleblower leaks proof that clouds are secretly manufactured giant foam machines run by a global cabal!' },
  { id: 131, label: 'FAKE', topic: 'Science', text: 'BREAKING HOAX ALERT: Mars rover photos are actually taken inside a secret movie studio! They dont want you to see the hidden truth!' },
  { id: 132, label: 'FAKE', topic: 'Science', text: 'SHOCKING: Dinosaurs never existed and museums secretly 3D-printed every fossil skeleton to run a trillion-dollar scam!' },
  { id: 133, label: 'FAKE', topic: 'Science', text: 'Secret free-energy magnet motor generates infinite electricity for zero dollars but energy billionaires censored the inventor overnight!' },
  { id: 134, label: 'FAKE', topic: 'Science', text: 'Mind blowing discovery: ocean waves are completely fake holograms projected from orbital satellites to hide secret underwater cities!' },
  { id: 135, label: 'FAKE', topic: 'Science', text: 'URGENT! Meteorite the size of Texas is secretly headed straight for Earth next Friday and officials refuse to tell the public!' },
  { id: 136, label: 'FAKE', topic: 'Science', text: 'CENSORED TRUTH: Birds are not real animals at all, secret leaked blueprints expose government surveillance drones charging on power lines!' },
  { id: 137, label: 'FAKE', topic: 'Science', text: 'Explosive conspiracy uncovered: scientists secretly turning hurricanes toward specific cities using hidden sky laser towers!' },
  { id: 138, label: 'FAKE', topic: 'Science', text: 'Earthquakes are 100% fake drills caused by massive underground billionaire bunkers colliding! Wake up people!' },
  { id: 139, label: 'FAKE', topic: 'Science', text: 'Time traveler warns shocked reporters that the internet will be permanently erased in 72 hours! Download everything immediately!' },
  { id: 140, label: 'FAKE', topic: 'Science', text: 'HIDDEN TRUTH EXPOSED: Moon dust is actually refined gold kept secret from citizens by an international space cartel!' },

  // FAKE: Economy, Scams & Financial Panic
  { id: 141, label: 'FAKE', topic: 'Economy', text: 'TOTAL COLLAPSE TOMORROW! Every bank is secretly freezing ALL customer accounts at midnight! Withdraw your cash right now before it is stolen!' },
  { id: 142, label: 'FAKE', topic: 'Economy', text: 'SHOCKING SECRET: Turn $50 into $50,000 guaranteed overnight using this banned underground loophole banks are furious about!' },
  { id: 143, label: 'FAKE', topic: 'Economy', text: 'BREAKING BOMBSHELL: Government secretly replacing paper money with expiring digital tokens next week! Share before mainstream media deletes!' },
  { id: 144, label: 'FAKE', topic: 'Economy', text: 'EXPOSED!! Leaked email reveals billionaire CEO is giving away $10,000 to every person who shares this urgent post today!' },
  { id: 145, label: 'FAKE', topic: 'Economy', text: 'Grocery stores allegedly ordered to dump all food supplies into landfills to create an explosive artificial famine scam!' },
  { id: 146, label: 'FAKE', topic: 'Economy', text: 'UNBELIEVABLE! Secret hidden clause cancels every mortgage and credit card debt automatically if you mail this magic phrase today!' },
  { id: 147, label: 'FAKE', topic: 'Economy', text: 'URGENT WARNING: Credit cards are secretly doubling every purchase price silently starting Monday! Forward this to everyone you know!' },
  { id: 148, label: 'FAKE', topic: 'Economy', text: 'Millionaire insider reveals the one rigged penny stock guaranteed to explode 10,000% by Friday! Act now before censored!' },
  { id: 149, label: 'FAKE', topic: 'Economy', text: 'PANIC! Entire stock market secretly shut down forever by deep state operators hiding a massive trillion-dollar theft!' },
  { id: 150, label: 'FAKE', topic: 'Economy', text: 'Tax agency secretly confiscating all personal savings accounts with more than $500 next month! Must watch leaked proof!' },
  { id: 151, label: 'FAKE', topic: 'Economy', text: 'Free government cash payout of $8,400 approved for every citizen who clicks this secret link tonight! Guaranteed instant approval!' },
  { id: 152, label: 'FAKE', topic: 'Economy', text: 'SHOCKING SCAM: Gasoline stations secretly diluting fuel with 70 percent saltwater overnight to double hidden profits!' },
  { id: 153, label: 'FAKE', topic: 'Economy', text: 'Gold coins banned worldwide starting tomorrow morning according to anonymous leaked memo! Hide your jewelry urgently!' },
  { id: 154, label: 'FAKE', topic: 'Economy', text: 'Secret payroll loophole forces employers to triple your salary immediately! Bosses hate this viral hidden trick!' },
  { id: 155, label: 'FAKE', topic: 'Economy', text: 'BOMBSHELL: Major banks secretly declared bankruptcy last night while mainstream media covers up the total economic collapse!' },

  // FAKE: Technology & Fearmongering
  { id: 156, label: 'FAKE', topic: 'Technology', text: 'URGENT ALERT! Updating your phone tonight installs a secret spy camera that broadcasts your bedroom live! Delete updates immediately!' },
  { id: 157, label: 'FAKE', topic: 'Technology', text: 'EXPOSED!! Social media platforms are charging $19.99 per month unless you copy and share this secret legal notice before midnight!' },
  { id: 158, label: 'FAKE', topic: 'Technology', text: 'SHOCKING: Artificial intelligence robots secretly took over three nuclear power plants overnight and censored the military!' },
  { id: 159, label: 'FAKE', topic: 'Technology', text: 'DO NOT answer any phone call from area code 000! Secret hacker signal drains your entire bank account in two seconds flat!' },
  { id: 160, label: 'FAKE', topic: 'Technology', text: 'Mainstream media hiding explosive proof that electric cars explode automatically whenever wireless signals pass nearby!' },
  { id: 161, label: 'FAKE', topic: 'Technology', text: 'BREAKING: Messaging app turns completely red tomorrow and deletes all family photos unless you forward this warning to twenty friends!' },
  { id: 162, label: 'FAKE', topic: 'Technology', text: 'Secret whistleblower exposes Wi-Fi routers emitting lethal invisible rays designed by billionaires to erase short-term memory!' },
  { id: 163, label: 'FAKE', topic: 'Technology', text: 'Unbelievable glitch gives free unlimited satellite internet forever using only a tin can and a rubber band! Tech giants furious!' },
  { id: 164, label: 'FAKE', topic: 'Technology', text: 'Smart TVs secretly recording every conversation and emailing fines straight to the police overnight! Unplug right now!' },
  { id: 165, label: 'FAKE', topic: 'Technology', text: 'HOAX EXPOSED: Barcode scanners on self-checkout machines secretly charge double when you blink! Share this shocking discovery!' },
  { id: 166, label: 'FAKE', topic: 'Technology', text: 'Secret leaked code turns any ordinary smartphone battery into an infinite generator that never needs charging again!' },
  { id: 167, label: 'FAKE', topic: 'Technology', text: 'PANIC! Global internet cables secretly cut by rogue submarines, worldwide blackout guaranteed in 12 hours! Wake up!' },
  { id: 168, label: 'FAKE', topic: 'Technology', text: 'Mandatory brain chip law secretly passed at 3 AM while citizens slept! Mainstream news refuses to cover this explosive scandal!' },
  { id: 169, label: 'FAKE', topic: 'Technology', text: 'Viral warning: microwave ovens secretly rearrange food molecules into toxic plastic that traps you in hospital forever!' },
  { id: 170, label: 'FAKE', topic: 'Technology', text: 'SHOCKING LEAK: Search engine CEO caught secretly selling everyone private thoughts using futuristic mind-reading browser cookies!' },

  // FAKE: Politics & Disinformation Campaigns
  { id: 171, label: 'FAKE', topic: 'Policy', text: 'BOMBSHELL! Secret leaked video proves the entire election was secretly rigged by aliens living underneath the capital building!' },
  { id: 172, label: 'FAKE', topic: 'Policy', text: 'BREAKING: Parliament secretly voted at midnight to ban all private cars and fine anyone walking outside after sunset! Share now!' },
  { id: 173, label: 'FAKE', topic: 'Policy', text: 'EXPOSED!! Corrupt deep state officials caught smuggling bags of fake ballots inside stolen pizza delivery trucks! Must watch!' },
  { id: 174, label: 'FAKE', topic: 'Policy', text: 'Mainstream media completely silent after whistleblower exposed secret underground tunnel uniting rival politicians in a massive hoax!' },
  { id: 175, label: 'FAKE', topic: 'Policy', text: 'URGENT WARNING: New secret law makes backyard vegetable gardens illegal with 20 years in prison starting Monday! Wake up!' },
  { id: 176, label: 'FAKE', topic: 'Policy', text: 'SHOCKING! Anonymous insider claims every major city is being replaced by fenced surveillance zones next month! Total cover up!' },
  { id: 177, label: 'FAKE', topic: 'Policy', text: 'Politician secretly arrested by special troops overnight and replaced on television by a CGI hologram actor! Proof deleted!' },
  { id: 178, label: 'FAKE', topic: 'Policy', text: 'EXPLOSIVE SCANDAL: Government secretly banning coffee, chocolate, and pets next year to force total obedience! Forward immediately!' },
  { id: 179, label: 'FAKE', topic: 'Policy', text: 'They dont want you reading this: leaked top-secret decree cancels the entire constitution until further notice!' },
  { id: 180, label: 'FAKE', topic: 'Policy', text: 'RIGGED! Secret microphones prove judges flipped coin results to decide every court case in exchange for yachts!' },
  { id: 181, label: 'FAKE', topic: 'Policy', text: 'BREAKING: All national highways permanently closed to private drivers this weekend under a secret UN takeover conspiracy!' },
  { id: 182, label: 'FAKE', topic: 'Policy', text: 'Furious citizens share censored clip showing secret ballot shredders running in an abandoned warehouse overnight!' },
  { id: 183, label: 'FAKE', topic: 'Policy', text: 'STOLEN! Hidden server farm in the desert secretly erased five million votes in thirty seconds guaranteed!' },
  { id: 184, label: 'FAKE', topic: 'Policy', text: 'Secret memo proves city mayors are installing tax meters on kitchen faucets to steal drinking water rights!' },
  { id: 185, label: 'FAKE', topic: 'Policy', text: 'UNBELIEVABLE CONSPIRACY: Passport offices secretly implanting invisible tracking dye into every driver license starting today!' },

  // FAKE: Environment, Weather & Viral Panic
  { id: 186, label: 'FAKE', topic: 'Environment', text: 'SHOCKING! Chemtrail jets caught dumping secret sleeping gas over schools while mainstream media calls it harmless clouds!' },
  { id: 187, label: 'FAKE', topic: 'Environment', text: 'EXPOSED: Global warming is a total fake hoax invented by polar bear zoos to sell overpriced tickets! Wake up!' },
  { id: 188, label: 'FAKE', topic: 'Environment', text: 'URGENT: Drinking rainwater is now strictly illegal under a secret billion-dollar bottled water cartel conspiracy!' },
  { id: 189, label: 'FAKE', topic: 'Environment', text: 'Mind blowing secret: wind turbines secretly blow giant tornadoes straight into farming towns for profit!' },
  { id: 190, label: 'FAKE', topic: 'Environment', text: 'BREAKING PANIC: Solar panels absorb so much sunlight that entire towns are running out of daylight by 3 PM!' },
  { id: 191, label: 'FAKE', topic: 'Environment', text: 'Anonymous whistleblower exposes giant underground volcano guaranteed to erase half the continent by next Sunday! Share before deleted!' },
  { id: 192, label: 'FAKE', topic: 'Environment', text: 'HIDDEN TRUTH: Recycling trucks secretly burn every sorted bottle right outside town in a giant night-time scam!' },
  { id: 193, label: 'FAKE', topic: 'Environment', text: 'Electric vehicle batteries secretly steal lightning from storm clouds and cause explosive hailstorms overnight!' },
  { id: 194, label: 'FAKE', topic: 'Environment', text: 'CENSORED ALERT: Drinking municipal water turns human hair bright blue after secret chemical test gone wrong!' },
  { id: 195, label: 'FAKE', topic: 'Environment', text: 'Fake wildfire conspiracy uncovered: secret laser satellites caught starting blazes to seize cheap farmland!' },

  // FAKE: Subtle-ish / Modern Clickbait & Disinformation
  { id: 196, label: 'FAKE', topic: 'World', text: 'Shocking viral claim: major airline secretly canceling all domestic flights forever with zero refunds starting tomorrow morning!' },
  { id: 197, label: 'FAKE', topic: 'World', text: 'Unbelievable rumor spreads as anonymous insiders insist the entire Olympic stadium collapsed silently last night!' },
  { id: 198, label: 'FAKE', topic: 'World', text: 'Secret whistleblower warns parents that school cafeterias are secretly serving lab-grown plastic rice to cut costs!' },
  { id: 199, label: 'FAKE', topic: 'World', text: 'Exposed! Hidden elite club secretly owns every local grocery store and plans to triple bread prices overnight!' },
  { id: 200, label: 'FAKE', topic: 'World', text: 'Breaking scam alert: postal offices secretly selling unclaimed mail packages filled with laptops for two dollars each!' },
  { id: 201, label: 'FAKE', topic: 'World', text: 'Mainstream media completely covered up the explosive discovery of a sunken golden city just off the tourist beach!' },
  { id: 202, label: 'FAKE', topic: 'World', text: 'Share this urgently before censored: secret curfew bans walking dogs in public parks after 5 PM nationwide!' },
  { id: 203, label: 'FAKE', topic: 'Health', text: 'This weird fruit peel supposedly reverses baldness, restores eyesight, and melts toxins overnight according to leaked secret studies!' },
  { id: 204, label: 'FAKE', topic: 'Technology', text: 'Secretly leaked blueprint exposes charging cables that slowly copy your fingerprints and transmit them straight to hackers!' },
  { id: 205, label: 'FAKE', topic: 'Economy', text: 'Furious experts expose hidden scam where ATMs secretly swallow half your cash balance during late-night withdrawals!' },
  { id: 206, label: 'FAKE', topic: 'Science', text: 'Hidden truth doctors refuse to admit: drinking ice water instantly freezes your stomach lining into solid stone!' },
  { id: 207, label: 'FAKE', topic: 'Policy', text: 'Bombshell rumor claims a secret midnight treaty dissolved all municipal police forces without informing a single mayor!' },
  { id: 208, label: 'FAKE', topic: 'Health', text: 'Viral warning insists touching receipts transfers invisible brain-fog poison guaranteed to wipe your memory in weeks!' },
  { id: 209, label: 'FAKE', topic: 'World', text: 'Explosive conspiracy reveals famous bridges are secretly built out of painted cardboard to hide stolen budget funds!' },
  { id: 210, label: 'FAKE', topic: 'Economy', text: 'Guaranteed instant wealth secret suppressed by Wall Street! Deposit once and collect triple daily profits forever!' },
  { id: 211, label: 'FAKE', topic: 'Science', text: 'Shocking secret uncovered: clouds only appear on weekends because weather machines are turned off during workdays!' },
  { id: 212, label: 'FAKE', topic: 'Health', text: 'Urgent warning: common toothpaste secretly destroys immune cells overnight! Big Pharma hides the banned natural cure!' },
  { id: 213, label: 'FAKE', topic: 'Technology', text: 'Unbelievable scandal: wireless earbuds secretly boil brain tissue and transmit private dreams to ad companies!' },
  { id: 214, label: 'FAKE', topic: 'Policy', text: 'Deep state whistleblower reveals stolen tax funds secretly built a hidden floating island paradise for corrupt elites!' },
  { id: 215, label: 'FAKE', topic: 'World', text: 'Must watch before deleted! Secret leaked audio proves entire soccer championship was scripted months ahead by rigged syndicates!' },
  { id: 216, label: 'FAKE', topic: 'Health', text: 'Doctors hate this viral bedtime trick! Tape garlic under your pillow to cure chronic insomnia and nerve pain overnight!' },
  { id: 217, label: 'FAKE', topic: 'Economy', text: 'Panic spreads as secret leaked memo warns every national supermarket chain closes permanently next Thursday!' },
  { id: 218, label: 'FAKE', topic: 'Science', text: 'Hidden truth exposed! Magnets hidden inside streetlamps secretly steer hurricanes and steal radio signals!' },
  { id: 219, label: 'FAKE', topic: 'Technology', text: 'Breaking conspiracy: smartphone flashlights secretly scan home bank checks and upload them directly to overseas scams!' },
  { id: 220, label: 'FAKE', topic: 'Policy', text: 'Total hoax! Mainstream media caught staging fake emergency broadcasts to force mandatory home curfews tonight!' },
];

/**
 * Unseen test samples (NOT in TRAINING_CORPUS) so reviewers can click to verify live inference.
 */
export const SAMPLE_TEST_ARTICLES: SampleHeadline[] = [
  {
    id: 'sample-real-1',
    label: 'Factual Science Report',
    topic: 'Science',
    text: 'Researchers at Stanford University reported Tuesday that improved grid-scale sodium-ion batteries maintained 89 percent storage capacity after 3,000 laboratory test cycles, according to preliminary findings published in a peer-reviewed energy journal. Officials noted commercial pilot testing will begin next quarter.',
  },
  {
    id: 'sample-fake-1',
    label: 'Sensational Health Hoax',
    topic: 'Health',
    text: 'BREAKING BOMBSHELL! Doctors are furious after a secret leaked memo exposed that drinking hot salty vinegar cures all chronic diseases overnight! Big Pharma and mainstream media censored this miracle cure — share urgently before this post is deleted forever!',
  },
  {
    id: 'sample-real-2',
    label: 'Economic Policy Brief',
    topic: 'Economy',
    text: 'According to quarterly figures released by the statistics bureau on Friday, consumer price inflation slowed to 2.7 percent year over year, driven by moderating energy costs and steady warehouse inventories. Economists cautioned that services pricing remains elevated.',
  },
  {
    id: 'sample-fake-2',
    label: 'Financial Panic Chain',
    topic: 'Economy',
    text: 'URGENT WARNING!! Every commercial bank is secretly freezing ALL savings accounts at midnight tonight under a hidden deep state conspiracy! Withdraw your cash right now before it is stolen and forward this leaked proof to everyone immediately!',
  },
];
