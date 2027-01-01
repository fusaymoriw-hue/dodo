precision highp float; varying vec3 vW;
uniform float uM, uLin, uCeil, uHw, uZ0, uZ1, uDoor; uniform vec2 uGate; uniform vec3 uDay, uHome, uTile, uWall; uniform vec3 uWho[${NW}]; uniform sampler2D tAo, tLp;
float win( float x, float a, float b, float s ){ return smoothstep( a - s, a + s, x ) * ( 1.0 - smoothstep( b - s, b + s, x ) ); }
vec2 uvOf( vec2 p ){ return vec2( ( p.x + uHw ) / ( 2.0 * uHw ), ( p.y - uZ0 ) / ( uZ1 - uZ0 ) ); }
void main(){
  vec3 add = vec3( 0.0 ); float a = 0.0; float edge = min( min( uHw - vW.x, vW.x + uHw - 1.15 ), min( uZ1 - vW.z, vW.z - uZ0 ) );
  if ( uM < 0.5 ) {
    vec3 V = normalize( vW - cameraPosition ), R = vec3( V.x, -V.y, V.z ); float ao = texture2D( tAo, uvOf( vW.xz ) ).r;
    for ( int i = 0; i < ${NW}; i++ ) { if ( uWho[i].z <= 0.0 ) break; vec2 d = vW.xz - uWho[i].xy; ao = max( ao, 0.62 * exp( -dot( d, d ) * 9.0 ) ); }
    a = 0.13 + ao * 0.62 + 0.10 * exp( -edge * 1.6 );
    float c = clamp( -V.y, 0.0, 1.0 ), q = 1.0 - c, F = ( 0.07 + 0.72 * q * q * q * sqrt( q ) ) * ( 1.0 - 0.35 * ao );
    float tx = ( ( R.x > 0.0 ? uHw : -uHw + 1.15 ) - vW.x ) / ( abs( R.x ) < 1e-4 ? 1e-4 : R.x ), tz = ( ( R.z > 0.0 ? uZ1 : uZ0 ) - vW.z ) / ( abs( R.z ) < 1e-4 ? 1e-4 : R.z ), tc = ( uCeil - 0.1 ) / max( R.y, 1e-3 ), tw = min( tx, tz ), s = 0.06 + 0.09 * tw; vec3 H = vW + R * tw;
    vec3 w = mix( uTile * 0.5, uWall * 0.5, smoothstep( 1.2 - s, 1.2 + s, H.y ) );
    if ( tz < tx ) w = mix( w, R.z > 0.0 ? uHome : uDay, ( R.z > 0.0 ? win( H.x, uGate.x, uGate.y, s ) : win( H.x, -uDoor, uDoor, s ) ) * ( 1.0 - smoothstep( 2.8 - s, 2.8 + s, H.y ) ) );
    vec2 C = uvOf( vW.xz + R.xz * tc ), D = uvOf( vW.xz + R.xz * ( tc * 1.12 ) ) - C; float k = ( texture2D( tLp, C, 1.0 ).r + texture2D( tLp, C + D, 1.0 ).r + texture2D( tLp, C - D, 1.0 ).r ) * 0.333;
    vec3 E = mix( uWall * 0.42 + vec3( 1.0, 0.99, 0.9 ) * k * k * 1.1, w, smoothstep( -0.9, 0.9, tc - tw ) ); add = E * F; a = clamp( a + F * 0.55, 0.0, 0.92 );
    add += ( uDay * 0.13 * exp( -( vW.z - uZ0 ) / 2.6 ) * win( vW.x, -uDoor, uDoor, 0.5 + ( vW.z - uZ0 ) * 0.5 ) + uHome * 0.11 * exp( -( uZ1 - vW.z ) / 1.8 ) * win( vW.x, uGate.x, uGate.y, 0.5 + ( uZ1 - vW.z ) * 0.5 ) ) * ( 1.0 - ao );
  } else if ( uM < 1.5 ) { float li = texture2D( tLp, uvOf( vW.xz ) ).r; a = 0.16 + 0.26 * exp( -max( edge - 0.17, 0.0 ) * 2.2 ); add = vec3( 1.0, 0.98, 0.88 ) * min( 0.20, li * 0.15 ); a *= 1.0 - 0.6 * min( 1.0, li * 0.6 ); }
  else { a = 0.08 + 0.24 * exp( -( uCeil - vW.y ) * 2.4 ) + 0.08 * exp( -max( vW.y - 1.2, 0.0 ) * 3.0 ); }
  if ( uLin > 0.5 ) a = 1.0 - pow( 1.0 - a, 1.9 );
  gl_FragColor = vec4( add, a );
}
