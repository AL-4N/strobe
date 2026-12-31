import type { CourseId } from '../courses/types.ts';

const [ONE, TWO, MECH, EM] = ['physics-1', 'physics-2', 'physics-c-mechanics', 'physics-c-em'] as const;

const on = (math: string, ...courses: CourseId[]): Partial<Record<CourseId, string>> => Object.fromEntries(courses.map((course) => [course, math]));

/**
 * The formulas College Board prints on its equation sheets, written the way each
 * course's sheet writes them. A step of "Why it works" names the ones it starts
 * from. Checked in December 2026 against the 2025 sheets for Physics 1 and
 * C: Mechanics and the 2026 sheets for Physics 2 and C: E&M.
 */
export const sheet = {
  // Motion
  velocity: on('v_x = v_{x0} + a_x t', ONE, MECH),
  position: on('x = x_0 + v_{x0} t + 1/2 a_x t^2', ONE, MECH),
  velocitySquared: on('v_x^2 = v_{x0}^2 + 2a_x (x - x_0)', ONE, MECH),
  distanceIntegral: on('Δx = ∫ v_x (t) dt', MECH),
  velocityIntegral: on('Δv_x = ∫ a_x (t) dt', MECH),
  centerOfMass: on('vec{r}_"cm" = {∫ vec{r} dm}/{∫ dm}', MECH),
  lineDensity: on('λ = d/{dℓ} m(ℓ)', MECH),

  // Forces
  newton: on('vec{a}_"sys" = {∑ vec{F}}/m_"sys" = vec{F}_"net"/m_"sys"', ONE, MECH),
  gravity: on('abs{vec{F}_g} = G {m_1 m_2}/r^2', ONE, MECH),
  friction: on('abs{vec{F}_f} ≤ abs{μvec{F}_N}', ONE, MECH),
  spring: on('vec{F}_s = -kΔvec{x}', ONE, MECH),
  centripetal: { ...on('a_c = v^2/r', ONE), ...on('a_c = v^2/r = rω^2', MECH) },

  // Energy
  kinetic: on('K = 1/2 mv^2', ONE, MECH),
  work: { ...on('W = F_∥ d = Fd cos θ', ONE), ...on('W = ∫_a^b vec{F} · dvec{r}', MECH) },
  workEnergy: on('ΔK = ∑ W_i = ∑ F_{∥,i} d_i', ONE, MECH),
  springEnergy: on('U_s = 1/2 k(Δx)^2', ONE, MECH),
  gravityEnergy: { ...on('U_G = -{Gm_1 m_2}/r', ONE), ...on('U_G = -G {m_1 m_2}/r', MECH) },
  height: on('ΔU_g = mgΔy', ONE, MECH),
  potentialSlope: on('F_x = -{dU(x)}/{dx}', MECH),
  potentialIntegral: on('ΔU = -∫_a^b vec{F}_"cf" (r) · dvec{r}', MECH),
  power: on('P_"avg" = W/{Δt} = {ΔE}/{Δt}', ONE, MECH),
  powerNow: { ...on('P_"inst" = F_∥ v = Fv cos θ', ONE), ...on('P_"inst" = {dW}/{dt}', MECH) },

  // Momentum
  momentum: on('vec{p} = mvec{v}', ONE, MECH),
  netForce: { ...on('vec{F}_"net" = {Δvec{p}}/{Δt} = m {Δvec{v}}/{Δt} = mvec{a}', ONE), ...on('vec{F}_"net" = {dvec{p}}/{dt}', MECH) },
  impulse: { ...on('vec{J} = vec{F}_"avg" Δt = Δvec{p}', ONE), ...on('vec{J} = ∫_{t_1}^{t_2} vec{F}_"net" (t) dt = Δvec{p}', MECH) },

  // Rotation
  rolling: on('v = rω', ONE, MECH),
  torque: { ...on('τ = r_⊥ F = rF sin θ', ONE), ...on('vec{τ} = vec{r} × vec{F}', MECH) },
  inertia: { ...on('I = ∑ m_i r_i^2', ONE), ...on('I_"tot" = ∑ I_i = ∑ m_i r_i^2', MECH) },
  inertiaIntegral: on('I = ∫ r^2 dm', MECH),
  parallelAxis: on('I^′ = I_"cm" + Md^2', ONE, MECH),
  angularNewton: on('α_"sys" = {∑ τ}/I_"sys" = τ_"net"/I_"sys"', ONE, MECH),
  spinEnergy: { ...on('K = 1/2 Iω^2', ONE), ...on('K_"rot" = 1/2 Iω^2', MECH) },
  angularMomentum: { ...on('L = Iω', ONE), ...on('vec{L} = vec{r} × vec{p} = Ivec{ω}', MECH) },
  orbitMomentum: on('L = rmv sin θ', ONE),
  angularImpulse: { ...on('ΔL = τΔt', ONE), ...on('ΔL = ∫ τ dt', MECH) },

  // Swinging back and forth
  period: { ...on('T = 1/f', ONE, TWO), ...on('T = {2π}/ω = 1/f', MECH) },
  springPeriod: on('T_s = 2π sqrt{m/k}', ONE, MECH),
  pendulum: on('T_p = 2π sqrt{ℓ/g}', ONE, MECH),
  physicalPendulum: on('T_"phys" = 2π sqrt{I/{mgd}}', MECH),
  oscillation: { ...on('x = A cos(2πft)', ONE), ...on('x = x_"max" cos(ωt + φ)', MECH) },

  // Fluids
  density: on('ρ = m/V', ONE),
  pressure: on('P = F_⊥/A', ONE, TWO),
  depth: on('P = P_0 + ρgh', ONE),
  gauge: on('P_"gauge" = ρgh', ONE),
  buoyancy: on('F_b = ρVg', ONE),
  continuity: on('A_1 v_1 = A_2 v_2', ONE),
  bernoulli: on('P_1 + ρgy_1 + 1/2 ρv_1^2 = P_2 + ρgy_2 + 1/2 ρv_2^2', ONE),

  // Heat
  idealGas: on('PV = nRT = Nk_B T', TWO),
  gasEnergy: on('U = 3/2 nRT = 3/2 Nk_B T', TWO),
  gasWork: on('W = -PΔV', TWO),
  firstLaw: on('ΔU = Q + W', TWO),

  // Charge and voltage
  coulomb: on('abs{vec{F}_E} = 1/{4πε_0} {abs{q_1 q_2}}/r^2 = k {abs{q_1 q_2}}/r^2', TWO, EM),
  field: on('vec{E} = vec{F}_E/q', TWO, EM),
  pointField: on('abs{vec{E}} = 1/{4πε_0} {abs{q}}/r^2 = k {abs{q}}/r^2', TWO),
  flux: on('Φ_E = ∫ vec{E} · dvec{A}', EM),
  gauss: on('∮ vec{E} · dvec{A} = q_"enc"/ε_0', EM),
  chargeDensity: on('Q_"total" = ∫ ρ(r) dV', EM),
  voltageSlope: on('E_x = -{dV}/{dx}', EM),
  chargeEnergy: on('ΔU_E = qΔV', TWO, EM),
  capacitance: on('C = Q/{ΔV}', TWO, EM),
  plates: { ...on('C = κε_0 A/d', TWO), ...on('C = {κε_0 A}/d', EM) },
  dielectric: on('κ = ε/ε_0', EM),
  capacitorEnergy: on('U_C = 1/2 QΔV', TWO, EM),
  capacitorsBeside: on('C_"eq,p" = ∑_i C_i', TWO, EM),

  // Circuits
  current: { ...on('I = {Δq}/{Δt}', TWO), ...on('I = {dq}/{dt}', EM) },
  ohm: on('I = {ΔV}/R', TWO, EM),
  electricPower: on('P = IΔV', TWO, EM),
  series: on('R_"eq,s" = ∑_i R_i', TWO, EM),
  parallel: on('1/R_"eq,p" = ∑_i 1/R_i', TWO, EM),
  chargingTime: on('τ = R_"eq" C_"eq"', TWO, EM),

  // Magnetism
  magnetForce: { ...on('F_B = qvB sin θ', TWO), ...on('vec{F}_B = q(vec{v} × vec{B})', EM) },
  wireForce: { ...on('F_B = IℓB sin θ', TWO), ...on('vec{F}_B = ∫ I(dvec{ℓ} × vec{B})', EM) },
  biotSavart: on('dvec{B} = μ_0/{4π} {I(dvec{ℓ} × hat{r})}/r^2', EM),
  magneticFlux: { ...on('Φ_B = abs{vec{B}} cos θ abs{vec{A}}', TWO), ...on('Φ_B = ∫ vec{B} · dvec{A}', EM) },
  faraday: { ...on('abs{ℰ} = abs{{ΔΦ_B}/{Δt}}', TWO), ...on('ℰ = ∮ vec{E} · dvec{ℓ} = -{dΦ_B}/{dt}', EM) },
  movingRod: on('ℰ = Bℓv', TWO),
  inductor: on('ℰ = -L {dI}/{dt}', EM),
  coilTime: on('τ = L/R_"eq"', EM),
  coilEnergy: on('U_L = 1/2 LI^2', EM),

  // Waves and light
  wave: on('λ = v/f', TWO),
  wholeWaves: on('ΔD = mλ', TWO),
  twoSlits: on('ΔD = d sin θ', TWO),
  stripes: on('d par{y_"max"/L} ≈ mλ', TWO),
  index: on('n = c/v', TWO),
  snell: on('n_1 sin θ_1 = n_2 sin θ_2', TWO),
  lens: on('1/s_i + 1/s_o = 1/f', TWO),
  magnification: on('abs{M} = abs{h_i/h_o} = abs{s_i/s_o}', TWO),
  photon: on('E = hf', TWO),
  lightWave: on('λ = c/f', TWO),
  photoelectric: on('K_"max" = hf - φ', TWO),
} satisfies Record<string, Partial<Record<CourseId, string>>>;

export type SheetId = keyof typeof sheet;

/** How this course's equation sheet writes a formula, or nothing if it isn't on there. */
export const printed = (id: SheetId, course: CourseId): string | undefined => (sheet[id] as Partial<Record<CourseId, string>>)[course];
