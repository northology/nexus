import { describe, expect, it } from 'vitest';
import { parseDtcgTokens } from '../core/dtcg.ts';

const SRC = 'docs/design/tokens.json';

describe('parseDtcgTokens', () => {
  describe('root validation and empty inputs', () => {
    it('rejects non-object roots with a problem and returns undefined', () => {
      for (const bad of [null, undefined, 'hello', 42, true, []]) {
        const problems: string[] = [];
        const res = parseDtcgTokens(bad, SRC, problems);
        expect(res).toBeUndefined();
        expect(problems.length).toBe(1);
        expect(problems[0]).toContain(SRC);
      }
    });

    it('returns undefined with zero problems for empty object or only silent DTCG types', () => {
      const problems: string[] = [];
      expect(parseDtcgTokens({}, SRC, problems)).toBeUndefined();
      expect(problems).toEqual([]);

      const silentOnly = {
        shadow: {
          $type: 'shadow',
          card: { $value: { color: '#00000033', offsetX: '0px', offsetY: '2px', blur: '8px', spread: '0px' } },
        },
        motion: {
          fast: { $type: 'duration', $value: '120ms' },
          ease: { $type: 'cubicBezier', $value: [0.2, 0, 0, 1] },
          trans: { $type: 'transition', $value: { duration: '120ms', delay: '0ms', timingFunction: [0.2, 0, 0, 1] } },
        },
        misc: {
          border: { $type: 'border', $value: { color: '#000', width: '1px', style: 'solid' } },
          grad: { $type: 'gradient', $value: [{ color: '#000', position: 0 }, { color: '#fff', position: 1 }] },
          stroke: { $type: 'strokeStyle', $value: 'dashed' },
          num: { $type: 'number', $value: 1.5 },
          fam: { $type: 'fontFamily', $value: ['Inter', 'sans-serif'] },
          wt: { $type: 'fontWeight', $value: 600 },
        },
      };
      const problems2: string[] = [];
      expect(parseDtcgTokens(silentOnly, SRC, problems2)).toBeUndefined();
      expect(problems2).toEqual([]);
    });
  });

  describe('group $type inheritance, sorting, $description, and caps', () => {
    it('inherits nearest ancestor $type, walks keys in sorted order, and preserves trimmed/capped $description', () => {
      const longDesc = 'x'.repeat(300);
      const raw = {
        color: {
          $type: 'color',
          $description: 'group description ignored on group',
          zebra: { $value: '#111111', $description: '  dark ink  ' },
          alpha: { $value: '#ffffff', $description: longDesc },
          override: { $type: 'dimension', $value: { value: 8, unit: 'px' }, $description: '   ' },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      expect(tokens).toBeDefined();
      expect(tokens?.source).toBe('dtcg');
      expect(tokens?.sourcePath).toBe(SRC);
      expect(tokens?.colors.map((c) => c.name)).toEqual(['alpha', 'zebra']);
      expect(tokens?.colors[0]?.description).toHaveLength(240);
      expect(tokens?.colors[1]?.description).toBe('dark ink');
      expect(tokens?.spacing).toEqual([
        { name: 'color-override', value: '8px', tokenPath: 'color.override' },
      ]);
      expect(tokens?.spacing[0]?.description).toBeUndefined();
    });

    it('caps nesting depth at MAX_DTCG_DEPTH = 16', () => {
      // Build depth 16 token (allowed) and depth 17 token (rejected)
      const makeNested = (depth: number, leaf: Record<string, unknown>): Record<string, unknown> => {
        let cur: Record<string, unknown> = leaf;
        for (let i = depth; i >= 1; i--) {
          cur = { [`g${i}`]: cur };
        }
        return cur;
      };
      const raw = {
        ok: makeNested(15, { $type: 'color', $value: '#123456' }), // total 16 segments: ok.g1...g15
        tooDeep: makeNested(16, { $type: 'color', $value: '#654321' }), // total 17 segments: tooDeep.g1...g16
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.colors).toHaveLength(1);
      expect(tokens?.colors[0]?.hex).toBe('#123456');
      expect(problems.length).toBe(1);
      expect(problems[0]).toContain('depth');
    });

    it('caps tokens per kind at MAX_DTCG_TOKENS_PER_KIND = 500', () => {
      const colorGroup: Record<string, unknown> = { $type: 'color' };
      for (let i = 0; i < 505; i++) {
        colorGroup[`c${String(i).padStart(3, '0')}`] = { $value: '#abcdef' };
      }
      const problems: string[] = [];
      const tokens = parseDtcgTokens({ color: colorGroup }, SRC, problems);
      expect(tokens?.colors).toHaveLength(500);
      expect(problems.length).toBe(1);
      expect(problems[0]).toContain('500');
    });
  });

  describe('color tokens: hex, DTCG 2025.10 structured sRGB, and Theme x Mode', () => {
    it('parses 3/4/6/8-digit hex and structured sRGB colors including clamping and alpha', () => {
      const raw = {
        color: {
          $type: 'color',
          hex3: { $value: '#abc' },
          hex4: { $value: '#abcd' },
          hex6: { $value: '#1a2b3c' },
          hex8: { $value: '#1a2b3c80' },
          srgbOpaque: { $value: { colorSpace: 'srgb', components: [1, 0.5, 0] } },
          srgbAlpha: { $value: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.5 } },
          srgbClamped: { $value: { colorSpace: 'srgb', components: [1.5, -0.2, 1], alpha: 1 } },
          oklchWithHex: { $value: { colorSpace: 'oklch', components: [0.6, 0.15, 30], hex: '#cc4422' } },
          oklchWithHexAlpha: { $value: { colorSpace: 'oklch', components: [0.6, 0.15, 30], hex: '#cc4422', alpha: 0.5 } },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      const byName = new Map(tokens?.colors.map((c) => [c.name, c.hex]));
      expect(byName.get('hex3')).toBe('#abc');
      expect(byName.get('hex4')).toBe('#abcd');
      expect(byName.get('hex6')).toBe('#1a2b3c');
      expect(byName.get('hex8')).toBe('#1a2b3c80');
      expect(byName.get('srgbOpaque')).toBe('#ff8000');
      expect(byName.get('srgbAlpha')).toBe('#00000080');
      expect(byName.get('srgbClamped')).toBe('#ff00ff');
      expect(byName.get('oklchWithHex')).toBe('#cc4422');
      expect(byName.get('oklchWithHexAlpha')).toBe('#cc442280');
    });

    it('rejects unsupported colorSpace without hex and malformed/NaN components while keeping valid siblings', () => {
      const raw = {
        color: {
          $type: 'color',
          good: { $value: '#223344' },
          badSpace: { $value: { colorSpace: 'oklch', components: [0.6, 0.15, 30] } },
          nanComp: { $value: { colorSpace: 'srgb', components: [Number.NaN, 0.5, 0.5] } },
          shortComp: { $value: { colorSpace: 'srgb', components: [1, 0] } },
          strComp: { $value: { colorSpace: 'srgb', components: ['none', 0.5, 0.5] } },
          badAlpha: { $value: { colorSpace: 'srgb', components: [1, 1, 1], alpha: Number.NaN } },
          badHex: { $value: 'rgb(255, 0, 0)' },
          badStructHex: { $value: { colorSpace: 'oklch', components: [0.5, 0.1, 20], hex: 'not-hex' } },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.colors).toEqual([
        { name: 'good', hex: '#223344', tokenPath: 'color.good' },
      ]);
      expect(problems).toHaveLength(7);
    });

    it('normalizes path-based Theme x Mode names and drops leading redundant category prefixes', () => {
      const raw = {
        color: {
          $type: 'color',
          light: {
            ground: { $value: '#faf9f7' },
          },
          dark: {
            surface: { sheet: { $value: '#1c1b1a' } },
          },
          semantic: {
            ink: { muted: { $value: '#555555' } },
          },
        },
        semantic: {
          $type: 'color',
          ground: {
            dark: { $value: '#141414' },
          },
        },
        modes: {
          $type: 'color',
          Dark: {
            ink: { $value: '#f5f4f0' },
          },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      expect(tokens?.colors).toEqual([
        { name: 'surface-sheet (dark)', hex: '#1c1b1a', tokenPath: 'color.dark.surface.sheet' },
        { name: 'ground (light)', hex: '#faf9f7', tokenPath: 'color.light.ground' },
        { name: 'ink-muted', hex: '#555555', tokenPath: 'color.semantic.ink.muted' },
        { name: 'ink (dark)', hex: '#f5f4f0', tokenPath: 'modes.Dark.ink' },
        { name: 'ground (dark)', hex: '#141414', tokenPath: 'semantic.ground.dark' },
      ]);
    });

    it('emits paired (light) and (dark) swatches from $extensions.modes and $extensions["com.nexus.modes"] without duplicates', () => {
      const raw = {
        primitive: {
          $type: 'color',
          stone: {
            '50': { $value: '#faf9f7' },
            '950': { $value: '#141414' },
          },
        },
        semantic: {
          $type: 'color',
          ground: {
            $value: '{primitive.stone.50}',
            $extensions: {
              modes: {
                light: '{primitive.stone.50}',
                dark: '{primitive.stone.950}',
              },
            },
          },
          accent: {
            $value: '#2255aa',
            $extensions: {
              'com.nexus.modes': {
                dark: '#6699ff',
              },
            },
          },
          lightOnly: {
            $value: '#eeeeee',
            $extensions: {
              modes: {
                light: '#eeeeee',
              },
            },
          },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);

      const semanticSwatches = tokens?.colors.filter((c) => c.tokenPath?.startsWith('semantic.'));
      expect(semanticSwatches).toEqual([
        { name: 'accent (light)', hex: '#2255aa', tokenPath: 'semantic.accent' },
        { name: 'accent (dark)', hex: '#6699ff', tokenPath: 'semantic.accent' },
        { name: 'ground (light)', hex: '#faf9f7', tokenPath: 'semantic.ground', aliasOf: 'primitive.stone.50' },
        { name: 'ground (dark)', hex: '#141414', tokenPath: 'semantic.ground', aliasOf: 'primitive.stone.950' },
        { name: 'lightOnly (light)', hex: '#eeeeee', tokenPath: 'semantic.lightOnly' },
      ]);
    });
  });

  describe('alias resolution, cycles, depth limits, and missing targets', () => {
    it('resolves multi-hop aliases, inherits target $type, and records immediate aliasOf', () => {
      const raw = {
        primitive: {
          stone: {
            '900': { $type: 'color', $value: '#1a1918' },
          },
          mid: { $value: '{primitive.stone.900}' },
        },
        semantic: {
          ink: { $value: '{primitive.mid}' },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      const ink = tokens?.colors.find((c) => c.tokenPath === 'semantic.ink');
      expect(ink).toEqual({
        name: 'ink',
        hex: '#1a1918',
        tokenPath: 'semantic.ink',
        aliasOf: 'primitive.mid',
      });
    });

    it('detects self, 2-node, and lasso circular aliases without throwing and preserves valid siblings', () => {
      const raw = {
        color: {
          $type: 'color',
          self: { $value: '{color.self}' },
          a: { $value: '{color.b}' },
          b: { $value: '{color.a}' },
          entry: { $value: '{color.x}' },
          x: { $value: '{color.y}' },
          y: { $value: '{color.x}' },
          valid: { $value: '#00aa55' },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.colors).toEqual([
        { name: 'valid', hex: '#00aa55', tokenPath: 'color.valid' },
      ]);
      expect(problems.some((p) => p === `${SRC}: token "color.self" has circular alias "{color.self}"`)).toBe(true);
      expect(problems.some((p) => p === `${SRC}: token "color.a" has circular alias "{color.a}"`)).toBe(true);
      expect(problems.some((p) => p === `${SRC}: token "color.entry" has circular alias "{color.x}"`)).toBe(true);
    });

    it('allows 12-hop alias chains and rejects chains deeper than MAX_ALIAS_DEPTH = 12', () => {
      const group: Record<string, unknown> = {
        $type: 'color',
        t00: { $value: '#112233' },
      };
      for (let i = 1; i <= 13; i++) {
        const cur = `t${String(i).padStart(2, '0')}`;
        const prev = `t${String(i - 1).padStart(2, '0')}`;
        group[cur] = { $value: `{chain.${prev}}` };
      }
      const problems: string[] = [];
      const tokens = parseDtcgTokens({ chain: group }, SRC, problems);
      expect(tokens?.colors.find((c) => c.tokenPath === 'chain.t12')).toEqual({
        name: 'chain-t12',
        hex: '#112233',
        tokenPath: 'chain.t12',
        aliasOf: 'chain.t11',
      });
      expect(tokens?.colors.find((c) => c.tokenPath === 'chain.t13')).toBeUndefined();
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('chain.t13');
      expect(problems[0]).toContain('12');
    });

    it('reports missing alias targets and preserves valid siblings', () => {
      const raw = {
        color: {
          $type: 'color',
          broken: { $value: '{primitive.does.not.exist}' },
          protoKey: { $value: '{constructor}' },
          toStrKey: { $value: '{toString}' },
          ok: { $value: '#334455' },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.colors).toEqual([
        { name: 'ok', hex: '#334455', tokenPath: 'color.ok' },
      ]);
      expect(problems).toEqual([
        `${SRC}: token "color.broken" references unknown alias "{primitive.does.not.exist}"`,
        `${SRC}: token "color.protoKey" references unknown alias "{constructor}"`,
        `${SRC}: token "color.toStrKey" references unknown alias "{toString}"`,
      ]);
      // Calling without optional problems array should also work silently.
      expect(parseDtcgTokens(raw, SRC)?.colors).toHaveLength(1);
    });

    it('handles broken aliases inside $extensions.modes and typography composite fields cleanly', () => {
      const raw = {
        color: {
          $type: 'color',
          surface: {
            $value: '#ffffff',
            $extensions: {
              modes: {
                light: '#ffffff',
                dark: '{missing.dark}',
              },
            },
          },
        },
        typography: {
          $type: 'typography',
          body: {
            $value: {
              fontFamily: '{typography.body}',
              fontSize: '{missing.size}',
              fontWeight: 500,
            },
          },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.colors).toEqual([
        { name: 'surface (light)', hex: '#ffffff', tokenPath: 'color.surface' },
      ]);
      expect(tokens?.typography).toEqual([
        { name: 'body', fontWeight: 500, tokenPath: 'typography.body' },
      ]);
      expect(problems).toEqual([
        `${SRC}: token "color.surface" references unknown alias "{missing.dark}"`,
        `${SRC}: token "typography.body" has circular alias "{typography.body}"`,
        `${SRC}: token "typography.body" references unknown alias "{missing.size}"`,
      ]);
    });
  });

  describe('typography composite tokens', () => {
    it('parses direct and aliased composite typography fields', () => {
      const raw = {
        font: {
          family: {
            sans: { $type: 'fontFamily', $value: ['Schibsted Grotesk', 'system-ui', 'sans-serif'] },
            mono: { $type: 'fontFamily', $value: 'Fragment Mono, monospace' },
          },
          weight: {
            semibold: { $type: 'fontWeight', $value: 600 },
          },
          leading: {
            tight: { $type: 'number', $value: 1.2 },
          },
        },
        scale: {
          $type: 'dimension',
          h1: { $value: { value: 2, unit: 'rem' } },
          tracking: { $value: '-0.02em' },
        },
        typography: {
          $type: 'typography',
          heading: {
            $value: {
              fontFamily: '{font.family.sans}',
              fontSize: '{scale.h1}',
              fontWeight: '{font.weight.semibold}',
              lineHeight: '{font.leading.tight}',
              letterSpacing: '{scale.tracking}',
            },
            $description: 'Page title style',
          },
          code: {
            $value: {
              fontFamily: ['Fragment Mono', 'monospace'],
              fontSize: { value: 13, unit: 'px' },
              fontWeight: '400',
              lineHeight: '1.5',
              letterSpacing: { value: 0, unit: 'px' },
            },
          },
          cardHeading: {
            $value: '{typography.heading}',
          },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      expect(tokens?.typography).toEqual([
        {
          name: 'cardHeading',
          fontFamily: 'Schibsted Grotesk, system-ui, sans-serif',
          fontSize: '2rem',
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacing: '-0.02em',
          tokenPath: 'typography.cardHeading',
          aliasOf: 'typography.heading',
        },
        {
          name: 'code',
          fontFamily: 'Fragment Mono, monospace',
          fontSize: '13px',
          fontWeight: '400',
          lineHeight: '1.5',
          letterSpacing: '0px',
          tokenPath: 'typography.code',
        },
        {
          name: 'heading',
          fontFamily: 'Schibsted Grotesk, system-ui, sans-serif',
          fontSize: '2rem',
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacing: '-0.02em',
          tokenPath: 'typography.heading',
          description: 'Page title style',
        },
      ]);
    });
  });

  describe('dimension tokens and routing', () => {
    it('routes radius/radii/rounded/corner/-radius segments to rounded[] and others to spacing[]', () => {
      const raw = {
        spacing: {
          $type: 'dimension',
          xs: { $value: { value: 4, unit: 'px' } },
          md: { $value: '1rem' },
          zero: { $value: '0' },
        },
        radius: {
          $type: 'dimension',
          sm: { $value: { value: 4, unit: 'px' } },
          pill: { $value: { value: 50, unit: '%' } },
        },
        component: {
          $type: 'dimension',
          'card-radius': { $value: '{radius.sm}' },
          corner: { lg: { $value: { value: 0.75, unit: 'em' } } },
          rounded: { md: { $value: '8px' } },
          radii: { xl: { $value: '16px' } },
        },
        measure: {
          prose: { $type: 'dimension', $value: '64ch' },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(problems).toEqual([]);
      expect(tokens?.spacing).toEqual([
        { name: 'measure-prose', value: '64ch', tokenPath: 'measure.prose' },
        { name: 'md', value: '1rem', tokenPath: 'spacing.md' },
        { name: 'xs', value: '4px', tokenPath: 'spacing.xs' },
        { name: 'zero', value: '0', tokenPath: 'spacing.zero' },
      ]);
      expect(tokens?.rounded).toEqual([
        { name: 'component-card-radius', value: '4px', tokenPath: 'component.card-radius', aliasOf: 'radius.sm' },
        { name: 'component-corner-lg', value: '0.75em', tokenPath: 'component.corner.lg' },
        { name: 'component-radii-xl', value: '16px', tokenPath: 'component.radii.xl' },
        { name: 'component-rounded-md', value: '8px', tokenPath: 'component.rounded.md' },
        { name: 'pill', value: '50%', tokenPath: 'radius.pill' },
        { name: 'sm', value: '4px', tokenPath: 'radius.sm' },
      ]);
    });

    it('rejects malformed dimension objects while preserving valid siblings', () => {
      const raw = {
        spacing: {
          $type: 'dimension',
          ok: { $value: { value: 12, unit: 'px' } },
          badUnit: { $value: { value: 12, unit: 'vh' } },
          badVal: { $value: { value: Number.NaN, unit: 'px' } },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.spacing).toEqual([
        { name: 'ok', value: '12px', tokenPath: 'spacing.ok' },
      ]);
      expect(problems).toHaveLength(2);
    });
  });

  describe('unsafe CSS value rejection', () => {
    it('rejects CSS injection patterns and >160 char strings while keeping safe siblings', () => {
      const raw = {
        spacing: {
          $type: 'dimension',
          safe: { $value: '16px' },
          semicolon: { $value: '16px; background: red' },
          braces: { $value: '16px}' },
          angle: { $value: '<script>' },
          backslash: { $value: '16px\\0' },
          newline: { $value: '16px\ncolor:red' },
          comment: { $value: '16px /* hack */' },
          urlCall: { $value: 'url(https://evil.example/x.png)' },
          exprCall: { $value: 'expression(alert(1))' },
          jsProto: { $value: 'javascript:alert(1)' },
          tooLong: { $value: 'a'.repeat(161) },
        },
        typography: {
          $type: 'typography',
          badFamily: {
            $value: {
              fontFamily: ['Inter', 'url(evil.woff2)'],
              fontSize: '14px',
            },
          },
          allBad: {
            $value: {
              fontFamily: 'Inter; color: red',
            },
          },
        },
      };
      const problems: string[] = [];
      const tokens = parseDtcgTokens(raw, SRC, problems);
      expect(tokens?.spacing).toEqual([
        { name: 'safe', value: '16px', tokenPath: 'spacing.safe' },
      ]);
      expect(tokens?.typography).toEqual([
        { name: 'badFamily', fontSize: '14px', tokenPath: 'typography.badFamily' },
      ]);
      // 10 bad spacing + 2 bad typography fields = 12 problems
      expect(problems).toHaveLength(12);
    });
  });
});
