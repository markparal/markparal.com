/* @ts-self-types="./mako_sgp4_wasm.d.ts" */

/**
 * Result of a GP fit
 *
 * Wraps a [`FitResult`] for use from JavaScript. Residuals and RMS values
 * come from the fitted element set, so they describe exactly what
 * [`Fit::satellite`] propagates.
 *
 * # Examples
 * ```rust
 * use mako_sgp4_wasm::{Satellite, fit_gp};
 *
 * // Sample states from a TLE every 10 minutes for 6 hours
 * let tle = "\
 * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
 * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
 * let sat = Satellite::new(tle).ok().unwrap();
 * let times: Vec<f64> = (0..37).map(|k| sat.epoch_unix_ms() + k as f64 * 600_000.0).collect();
 * let states: Vec<f64> = (0..37)
 *     .flat_map(|k| sat.propagate(k as f64 * 10.0).ok().unwrap())
 *     .collect();
 *
 * // Fit them back with no stated noise
 * let fit = fit_gp(&times, &states, 0.0, 0.0).ok().unwrap();
 * assert!(fit.rms_position_km().unwrap() < 1e-3);
 * ```
 */
export class Fit {
    static __wrap(ptr) {
        const obj = Object.create(Fit.prototype);
        obj.__wbg_ptr = ptr;
        FitFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        FitFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_fit_free(ptr, 0);
    }
    /**
     * Covariance of the fitted unknowns
     *
     * Row-major 7 x 7 in the order n (Kozai) \[rad/min\], a_f, a_g, chi, psi
     * \[\], lambda \[rad\], B* \[1/ER\]. a_f, a_g, chi, psi and lambda use
     * the retrograde factor given by `retrogradeFactor`.
     *
     * # Returns
     * * `covariance` - 49 values
     * @returns {Float64Array}
     */
    get covariance() {
        const ret = wasm.fit_covariance(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * Jacobian builds, summed over all outlier passes
     *
     * # Returns
     * * `iterations` - Number of Jacobian builds
     * @returns {number}
     */
    get iterations() {
        const ret = wasm.fit_iterations(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Indices of the rejected observations
     *
     * # Returns
     * * `rejected` - Input indices, ascending
     * @returns {Uint32Array}
     */
    get rejected() {
        const ret = wasm.fit_rejected(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Position residuals in radial, in-track and cross-track axes
     *
     * Observed minus computed, one per input observation, rejected ones
     * included. An observation without a position would hold three NaNs, so
     * the indices always match the input.
     *
     * # Returns
     * * `residuals` - `[r0, i0, c0, r1, ...]` \[km\]
     * @returns {Float64Array}
     */
    get residualsRic() {
        const ret = wasm.fit_residualsRic(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * Retrograde factor of the covariance
     *
     * Defines a_f, a_g, chi, psi and lambda in `covariance`: +1 if the
     * starting orbit is at or below 90 deg inclination, else -1, kept for
     * the whole fit, so a fit near 90 deg can end on either side.
     *
     * # Returns
     * * `factor` - +1 or -1
     * @returns {number}
     */
    get retrogradeFactor() {
        const ret = wasm.fit_retrogradeFactor(this.__wbg_ptr);
        return ret;
    }
    /**
     * RMS of the 3D position residuals over kept observations
     *
     * # Returns
     * * `rms` - Position RMS \[km\], or `undefined` if no kept observation has
     *   a position, which can't happen with states or positions
     * @returns {number | undefined}
     */
    get rmsPositionKm() {
        const ret = wasm.fit_rmsPositionKm(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * RMS of the 3D velocity residuals over kept observations
     *
     * # Returns
     * * `rms` - Velocity RMS \[km/s\], or `undefined` for a position-only fit
     * @returns {number | undefined}
     */
    get rmsVelocityKmPerS() {
        const ret = wasm.fit_rmsVelocityKmPerS(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * The fitted element set, ready to propagate or write out
     *
     * # Returns
     * * `satellite` - A copy of the fitted element set
     * @returns {Satellite}
     */
    satellite() {
        const ret = wasm.fit_satellite(this.__wbg_ptr);
        return Satellite.__wrap(ret);
    }
    /**
     * Variance factor of the fit
     *
     * # Returns
     * * `factor` - The variance factor, or `undefined` for a single state
     * @returns {number | undefined}
     */
    get varianceFactor() {
        const ret = wasm.fit_varianceFactor(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
}
if (Symbol.dispose) Fit.prototype[Symbol.dispose] = Fit.prototype.free;

/**
 * SGP4 propagator for a single satellite
 *
 * Wraps an initialized [`Sgp4`] model for use from JavaScript. All times are minutes since
 * the element set epoch, and all positions are in kilometers.
 *
 * # Examples
 * ```rust
 * use mako_sgp4_wasm::Satellite;
 *
 * // Parse a TLE
 * let tle = "\
 * ISS (ZARYA)
 * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
 * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
 * let sat = Satellite::new(tle).ok().unwrap();
 *
 * // Propagate one orbit at 1 minute steps
 * let track = sat.track_teme(0.0, 92.0, 1.0);
 * assert_eq!(track.len(), 93 * 3);
 * ```
 */
export class Satellite {
    static __wrap(ptr) {
        const obj = Object.create(Satellite.prototype);
        obj.__wbg_ptr = ptr;
        SatelliteFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SatelliteFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_satellite_free(ptr, 0);
    }
    /**
     * Deep space flag
     *
     * # Returns
     * * `deep_space` - True if propagated with SDP4 (period of 225 minutes or more)
     * @returns {boolean}
     */
    get deepSpace() {
        const ret = wasm.satellite_deepSpace(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Orbital eccentricity
     *
     * # Returns
     * * `eccentricity` - Eccentricity \[\]
     * @returns {number}
     */
    get eccentricity() {
        const ret = wasm.satellite_eccentricity(this.__wbg_ptr);
        return ret;
    }
    /**
     * Element set epoch as Unix time
     *
     * Pass to `new Date()` in JavaScript.
     *
     * # Returns
     * * `epoch_unix_ms` - Milliseconds since 1970-01-01 00:00:00 UTC \[ms\]
     * @returns {number}
     */
    get epochUnixMs() {
        const ret = wasm.satellite_epochUnixMs(this.__wbg_ptr);
        return ret;
    }
    /**
     * Greenwich mean sidereal time (GMST)
     *
     * Rotate an Earth model by this angle about its polar axis to align it with the TEME frame.
     *
     * # Arguments
     * * `t` - Minutes since epoch \[min\]
     *
     * # Returns
     * * `theta_g` - GMST \[rad\], wrapped to \[0, 2 * pi)
     *
     * # Examples
     * ```rust
     * use std::f64::consts::PI;
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // GMST is always within one revolution
     * let theta_g = sat.gmst(0.0);
     * assert!((0.0..2.0 * PI).contains(&theta_g));
     * ```
     * @param {number} t
     * @returns {number}
     */
    gmst(t) {
        const ret = wasm.satellite_gmst(this.__wbg_ptr, t);
        return ret;
    }
    /**
     * Orbital inclination
     *
     * # Returns
     * * `inclination_deg` - Inclination \[deg\]
     * @returns {number}
     */
    get inclinationDeg() {
        const ret = wasm.satellite_inclinationDeg(this.__wbg_ptr);
        return ret;
    }
    /**
     * Convert Unix time to minutes since epoch
     *
     * # Arguments
     * * `unix_ms` - Milliseconds since 1970-01-01 00:00:00 UTC, e.g. `Date.now()` \[ms\]
     *
     * # Returns
     * * `t` - Minutes since epoch \[min\]
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // One hour after epoch is 60 minutes
     * let t = sat.minutes_since_epoch(sat.epoch_unix_ms() + 3_600_000.0);
     * assert!((t - 60.0).abs() < 1e-6);
     * ```
     * @param {number} unix_ms
     * @returns {number}
     */
    minutesSinceEpoch(unix_ms) {
        const ret = wasm.satellite_minutesSinceEpoch(this.__wbg_ptr, unix_ms);
        return ret;
    }
    /**
     * Object name
     *
     * # Returns
     * * `name` - Object name, or an empty string if none was given
     * @returns {string}
     */
    get name() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.satellite_name(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Parse the first element set in a string
     *
     * Accepts a TLE (2 or 3 lines) or an OMM in KVN format. Text whose first
     * line other than a KVN `COMMENT` starts with `CCSDS_OMM_VERS`, in any
     * case, is parsed as OMM KVN, otherwise as TLE.
     *
     * # Arguments
     * * `text` - Element set text
     *
     * # Returns
     * * `Ok(Satellite)` - Initialized propagator for the first element set
     * * `Err(JsError)` - If no element set could be parsed
     *
     * # Errors
     * * If `text` is empty, cannot be parsed, or contains no element sets
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE without a name line
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     * assert_eq!(sat.norad_id(), 25544);
     * ```
     * @param {string} text
     */
    constructor(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.satellite_new(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        SatelliteFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * NORAD satellite catalog number
     *
     * # Returns
     * * `norad_id` - Catalog number
     * @returns {number}
     */
    get noradId() {
        const ret = wasm.satellite_noradId(this.__wbg_ptr);
        return ret;
    }
    /**
     * Orbital period from the element set mean motion
     *
     * # Returns
     * * `period` - Period \[min\]
     * @returns {number}
     */
    get periodMinutes() {
        const ret = wasm.satellite_periodMinutes(this.__wbg_ptr);
        return ret;
    }
    /**
     * Propagate to a single time
     *
     * # Arguments
     * * `t` - Minutes since epoch \[min\]
     *
     * # Returns
     * * `Ok(state)` - `[x, y, z, vx, vy, vz]` in TEME \[km, km/s\]
     * * `Err(JsError)` - If propagation fails
     *
     * # Errors
     * * If intermediate orbital elements become non-physical (e.g. the satellite decays)
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // Propagate to epoch
     * let state = sat.propagate(0.0).ok().unwrap();
     * assert_eq!(state.len(), 6);
     * ```
     * @param {number} t
     * @returns {Float64Array}
     */
    propagate(t) {
        const ret = wasm.satellite_propagate(this.__wbg_ptr, t);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * Fit a new element set, starting from this one
     *
     * As [`fit_gp`], with this element set as the initial guess. Its name,
     * catalog number and other identifying fields carry over, as do ndot and
     * nddot, and its B* centers the B* prior.
     *
     * # Arguments
     * * `times_unix_ms` - Observation times, milliseconds since 1970-01-01 00:00:00 UTC \[ms\]
     * * `data` - TEME states `[x, y, z, vx, vy, vz, ...]` \[km, km/s\] or positions
     *   `[x, y, z, ...]` \[km\], one per time
     * * `position_sigma` - One-sigma position noise \[km\], at least 0
     * * `velocity_sigma` - One-sigma velocity noise \[km/s\], at least 0; unused for positions
     *
     * # Returns
     * * `Ok(Fit)` - The converged fit
     * * `Err(JsError)` - As for [`fit_gp`]
     *
     * # Errors
     * * As for [`fit_gp`]
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Positions every 10 minutes for 6 hours from a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     * let times: Vec<f64> = (0..37).map(|k| sat.epoch_unix_ms() + k as f64 * 600_000.0).collect();
     * let positions: Vec<f64> = (0..37)
     *     .flat_map(|k| sat.propagate(k as f64 * 10.0).ok().unwrap()[..3].to_vec())
     *     .collect();
     *
     * // Refit from the TLE with 10 m noise; the catalog number carries over
     * let fit = sat.refit(&times, &positions, 0.01, 0.0).ok().unwrap();
     * assert_eq!(fit.satellite().norad_id(), 25544);
     * ```
     * @param {Float64Array} times_unix_ms
     * @param {Float64Array} data
     * @param {number} position_sigma
     * @param {number} velocity_sigma
     * @returns {Fit}
     */
    refit(times_unix_ms, data, position_sigma, velocity_sigma) {
        const ptr0 = passArrayF64ToWasm0(times_unix_ms, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.satellite_refit(this.__wbg_ptr, ptr0, len0, ptr1, len1, position_sigma, velocity_sigma);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return Fit.__wrap(ret[0]);
    }
    /**
     * Write the element set as an OMM in KVN format
     *
     * # Returns
     * * `Ok(String)` - One OMM record
     * * `Err(JsError)` - If a field can't be written
     *
     * # Errors
     * * If the OMM writer rejects the element set
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // Write it as OMM KVN
     * let text = sat.to_omm_kvn().ok().unwrap();
     * assert!(text.contains("NORAD_CAT_ID   = 25544"));
     * ```
     * @returns {string}
     */
    toOmmKvn() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.satellite_toOmmKvn(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Write the element set as a TLE
     *
     * # Returns
     * * `Ok(String)` - Two lines, or three with a name line
     * * `Err(JsError)` - If a field doesn't fit the TLE format
     *
     * # Errors
     * * If the TLE writer rejects the element set, for example a catalog
     *   number above 339999
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // Write it back: the same two data lines
     * let text = sat.to_tle().ok().unwrap();
     * assert!(text.starts_with("1 25544U 98067A   08264.51782528"));
     * ```
     * @returns {string}
     */
    toTle() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.satellite_toTle(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Propagate a geodetic ground track
     *
     * Positions are rotated into an Earth-fixed frame by GMST (neglecting polar motion) and
     * converted to geodetic coordinates on the WGS-84 ellipsoid. Stops early if propagation
     * fails (e.g. the satellite decays) or after 1,000,000 points.
     *
     * # Arguments
     * * `start` - First time, minutes since epoch \[min\]
     * * `end` - Last time, minutes since epoch \[min\]
     * * `step` - Time step \[min\]
     *
     * # Returns
     * * `track` - `[lat0, lon0, alt0, ...]` \[deg, deg, km\], empty if `step` is not positive,
     *   `end` is before `start`, or any input is not finite
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // Altitude at epoch is a few hundred kilometers
     * let track = sat.track_geodetic(0.0, 0.0, 1.0);
     * assert!((300.0..450.0).contains(&track[2]));
     * ```
     * @param {number} start
     * @param {number} end
     * @param {number} step
     * @returns {Float64Array}
     */
    trackGeodetic(start, end, step) {
        const ret = wasm.satellite_trackGeodetic(this.__wbg_ptr, start, end, step);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * Propagate a TEME position track
     *
     * Stops early if propagation fails (e.g. the satellite decays) or after 1,000,000 points.
     *
     * # Arguments
     * * `start` - First time, minutes since epoch \[min\]
     * * `end` - Last time, minutes since epoch \[min\]
     * * `step` - Time step \[min\]
     *
     * # Returns
     * * `track` - `[x0, y0, z0, x1, y1, z1, ...]` in TEME \[km\], empty if `step` is not positive,
     *   `end` is before `start`, or any input is not finite
     *
     * # Examples
     * ```rust
     * use mako_sgp4_wasm::Satellite;
     *
     * // Parse a TLE
     * let tle = "\
     * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
     * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
     * let sat = Satellite::new(tle).ok().unwrap();
     *
     * // Propagate 90 minutes at 1 minute steps (91 points)
     * let track = sat.track_teme(0.0, 90.0, 1.0);
     * assert_eq!(track.len(), 91 * 3);
     * ```
     * @param {number} start
     * @param {number} end
     * @param {number} step
     * @returns {Float64Array}
     */
    trackTeme(start, end, step) {
        const ret = wasm.satellite_trackTeme(this.__wbg_ptr, start, end, step);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
}
if (Symbol.dispose) Satellite.prototype[Symbol.dispose] = Satellite.prototype.free;

/**
 * Fit a GP element set to TEME states or positions
 *
 * Runs mako-sgp4's `fit_gp` with default options. `data` holds 6 values per
 * time for states or 3 for positions. The fit epoch is the latest
 * observation time, rounded to the TLE epoch grid. Position-only data
 * usually needs a starting element set; use [`Satellite::refit`] for that.
 *
 * # Arguments
 * * `times_unix_ms` - Observation times, milliseconds since 1970-01-01 00:00:00 UTC \[ms\]
 * * `data` - TEME states `[x, y, z, vx, vy, vz, ...]` \[km, km/s\] or positions
 *   `[x, y, z, ...]` \[km\], one per time
 * * `position_sigma` - One-sigma position noise \[km\], at least 0
 * * `velocity_sigma` - One-sigma velocity noise \[km/s\], at least 0; unused for positions
 *
 * # Returns
 * * `Ok(Fit)` - The converged fit
 * * `Err(JsError)` - If the input is malformed or the fit fails
 *
 * # Errors
 * * If `data` isn't 3 or 6 values per time, or a time isn't finite
 * * If the fit rejects the input or doesn't converge; the message names the
 *   reason, with the RMS for a fit that didn't converge
 *
 * # Examples
 * ```rust
 * use mako_sgp4_wasm::{Satellite, fit_gp};
 *
 * // States every 10 minutes for 6 hours from a TLE
 * let tle = "\
 * 1 25544U 98067A   08264.51782528 -.00002182 -00100-2 -11606-4 0  2921
 * 2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537";
 * let sat = Satellite::new(tle).ok().unwrap();
 * let times: Vec<f64> = (0..37).map(|k| sat.epoch_unix_ms() + k as f64 * 600_000.0).collect();
 * let states: Vec<f64> = (0..37)
 *     .flat_map(|k| sat.propagate(k as f64 * 10.0).ok().unwrap())
 *     .collect();
 *
 * // Fit with 10 m and 1 cm/s noise; nothing is rejected
 * let fit = fit_gp(&times, &states, 0.01, 1e-5).ok().unwrap();
 * assert!(fit.rejected().is_empty());
 * ```
 * @param {Float64Array} times_unix_ms
 * @param {Float64Array} data
 * @param {number} position_sigma
 * @param {number} velocity_sigma
 * @returns {Fit}
 */
export function fitGp(times_unix_ms, data, position_sigma, velocity_sigma) {
    const ptr0 = passArrayF64ToWasm0(times_unix_ms, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArrayF64ToWasm0(data, wasm.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ret = wasm.fitGp(ptr0, len0, ptr1, len1, position_sigma, velocity_sigma);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return Fit.__wrap(ret[0]);
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_30c8987f7c2ed4e2: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_throw_41e9ee4f547fc59a: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./mako_sgp4_wasm_bg.js": import0,
    };
}

const FitFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_fit_free(ptr, 1));
const SatelliteFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_satellite_free(ptr, 1));

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat64ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('mako_sgp4_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
