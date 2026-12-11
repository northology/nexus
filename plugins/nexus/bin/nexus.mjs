import { createRequire as __nexusRequire } from 'node:module'; const require = __nexusRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
      }
      return new _Code(code);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str2(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str2;
    function addCodeArg(code, arg) {
      if (arg instanceof _Code)
        code.push(...arg._items);
      else if (arg instanceof Name)
        code.push(arg);
      else
        code.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str2`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify4(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify4;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix) {
        return new code_1.Name(this._newName(prefix));
      }
      _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
      }
      _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
          throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return this._names[prefix] = { prefix, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line3 = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line3 : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
      }
      getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
          if (name.scopePath === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return (0, code_1._)`${scopeName}${name.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
          if (name.value === void 0)
            throw new Error(`CodeGen: name "${name}" has no value`);
          return name.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
          const vs = values[prefix];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
          vs.forEach((name) => {
            if (nameSet.has(name))
              return;
            nameSet.set(name, UsedValueState.Started);
            let c = valueCode(name);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
              code = (0, code_1._)`${code}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name);
            }
            nameSet.set(name, UsedValueState.Completed);
          });
        }
        return code;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code) {
        super();
        this.code = code;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i].optimizeNodes();
          if (Array.isArray(n))
            nodes.splice(i, 1, ...n);
          else if (n)
            nodes[i] = n;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n = nodes[i];
          if (n.optimizeNames(names, constants))
            continue;
          subtractNames(names, n.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code += "else " + this.else.render(opts);
        return code;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
          code += this.catch.render(opts);
        if (this.finally)
          code += this.finally.render(opts);
        return code;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix) {
        return this._scope.name(prefix);
      }
      // reserves unique name in the external scope
      scopeName(prefix) {
        return this._extScope.name(prefix);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
        vs.add(name);
        return name;
      }
      getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
          if (code.length > 1)
            code.push(",");
          code.push(key);
          if (key !== value || this.opts.es5) {
            code.push(":");
            (0, code_1.addCodeArg)(code, value);
          }
        }
        code.push("}");
        return new code_1._Code(code);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name, (0, code_1._)`${arr}[${i}]`);
            forBody(name);
          });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
          this.code(body).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n = 1) {
        while (n-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || N2 && n instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n) {
        const c = constants[n.str];
        if (c === void 0 || names[n.str] !== 1)
          return n;
        delete names[n.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash = {};
      for (const item of arr)
        hash[item] = true;
      return hash;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema) {
      if (typeof schema == "boolean")
        return schema;
      if (Object.keys(schema).length === 0)
        return true;
      checkUnknownRules(it, schema);
      return !schemaHasRules(schema, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema === "boolean")
        return;
      const rules = self.RULES.keywords;
      for (const key in schema) {
        if (!rules[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema, rules) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (rules[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema, RULES) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
      if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
          return schema;
        if (typeof schema == "string")
          return (0, codegen_1._)`${schema}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str2) {
      return unescapeJsonPointer(decodeURIComponent(str2));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str2) {
      return encodeURIComponent(escapeJsonPointer(str2));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str2) {
      if (typeof str2 == "number")
        return `${str2}`;
      return str2.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str2) {
      return str2.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type;
    (function(Type2) {
      Type2[Type2["Num"] = 0] = "Num";
      Type2[Type2["Str"] = 1] = "Str";
    })(Type || (exports.Type = Type = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber2 = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber2 ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber2 ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js
var require_errors = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params, message: message2 }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message2 == "function" ? message2(cxt) : message2]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema, validateName } = it;
      if (schema === false) {
        falseSchemaError(it, false);
      } else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema } = it;
      if (schema === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema, self }, type) {
      const group = self.RULES.types[type];
      return group && group !== true && shouldUseGroup(schema, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema, group) {
      return group.rules.some((rule) => shouldUseRule(schema, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema, rule) {
      var _a;
      return schema[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema) {
      const types = getJSONTypes(schema.type);
      const hasNull = types.includes("null");
      if (hasNull) {
        if (schema.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types.length && schema.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
          types.push("null");
      }
      return types;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types.every(rules_1.isJSONType))
        return types;
      throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types, opts.coerceTypes);
      const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types, coerceTypes) {
      return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types = (0, util_1.toHash)(dataTypes);
      if (types.array && types.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types.number)
        delete types.integer;
      for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema }) => `must be ${schema}`,
      params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._)`{type: ${schema}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it
      };
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context2, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context2 !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context2}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema, keyword, it } = cxt;
      if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
      const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate2 = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate2);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema) : st === "object" ? schema && typeof schema == "object" && !Array.isArray(schema) : typeof schema == st || allowUndefined && typeof schema == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema, "", schema);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema && typeof schema == "object" && !Array.isArray(schema)) {
        pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema) {
          var sch = schema[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema);
          }
        }
        post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str2) {
      return str2.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema, limit = true) {
      if (typeof schema == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema);
      if (!limit)
        return false;
      return countKeys(schema) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema) {
      for (const key in schema) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema) {
      let count2 = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count2++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count2 += countKeys(sch));
        }
        if (count2 === Infinity)
          return Infinity;
      }
      return count2;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema, baseId) {
      if (typeof schema == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema, opts) {
      const schId = typeof schema == "object" && schema[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema, self }) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema, gen, opts } = it;
      if (opts.$comment && schema.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
      schemaKeywords(it, types, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema, errSchemaPath, opts, self } = it;
      if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema, opts } = it;
      if (schema.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
      const msg = schema.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types, typeErrors, errsCount) {
      const { gen, schema, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types.length === 1 && types[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types) {
      if (!types.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
      }
      types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules = it.self.RULES.all;
      for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type } = rule.definition;
          if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append, errorPaths);
      }
      _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments = jsonPointer.split("/");
      for (const segment of segments) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
          schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines: lines2 } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines: lines2, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate2 = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate2 });
        validate2.errors = null;
        validate2.schema = sch.schema;
        validate2.schemaEnv = sch;
        if (sch.$async)
          validate2.$async = true;
        if (this.opts.code.source === true) {
          validate2.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate2.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate2.source)
            validate2.source.evaluated = (0, codegen_1.stringify)(validate2.evaluated);
        }
        sch.validate = validate2;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve19.call(this, root, ref);
      if (_sch === void 0) {
        const schema = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema)
          _sch = new SchemaEnv({ schema, schemaId, root, baseId });
      }
      if (_sch === void 0)
        return;
      return root.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve19(root, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
    }
    function resolveSchema(root, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
      if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema, root }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
          return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema = partSchema;
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema, schemaId, root, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isPort = RegExp.prototype.test.bind(/^\d*$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u);
    var isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u);
    var isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u);
    var BYTE_HEX = new Array(256);
    {
      const HEX_DIGITS = "0123456789ABCDEF";
      for (let i = 0; i < 256; i++) {
        BYTE_HEX[i] = "%" + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 15];
      }
    }
    function percentEncodeNonAscii(cp) {
      if (cp < 2048) {
        return BYTE_HEX[192 | cp >> 6] + BYTE_HEX[128 | cp & 63];
      }
      if (cp < 65536) {
        return BYTE_HEX[224 | cp >> 12] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
      }
      return BYTE_HEX[240 | cp >> 18] + BYTE_HEX[128 | cp >> 12 & 63] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
    }
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (code === 48) {
          continue;
        }
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code = input[i].charCodeAt(0);
        if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/);
    var isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/);
    var isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/);
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function isZoneIdentifier(zone) {
      if (zone.length === 0) return false;
      for (let i = 0; i < zone.length; i++) {
        if (isZoneCharacter(zone[i])) continue;
        if (zone[i] === "%" && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
          i += 2;
          continue;
        }
        return false;
      }
      return true;
    }
    function compressIPv6ZeroRun(hextets) {
      let bestStart = -1;
      let bestLength = 0;
      let runStart = -1;
      let runLength = 0;
      for (let i = 0; i < hextets.length; i++) {
        if (hextets[i] === "0") {
          if (runStart === -1) runStart = i;
          runLength++;
          if (runLength > bestLength) {
            bestLength = runLength;
            bestStart = runStart;
          }
        } else {
          runStart = -1;
          runLength = 0;
        }
      }
      if (bestLength < 2) return hextets.join(":");
      const head = hextets.slice(0, bestStart).join(":");
      const tail = hextets.slice(bestStart + bestLength).join(":");
      return head + "::" + tail;
    }
    function normalizeIPv6Address(input) {
      const compression = input.indexOf("::");
      if (compression !== -1 && input.indexOf("::", compression + 1) !== -1) return void 0;
      const left = compression === -1 ? input.split(":") : input.slice(0, compression).split(":");
      const right = compression === -1 ? [] : input.slice(compression + 2).split(":");
      if (compression !== -1) {
        if (left.length === 1 && left[0] === "") left.length = 0;
        if (right.length === 1 && right[0] === "") right.length = 0;
      }
      const parts = left.concat(right);
      let hextetCount = 0;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (part === "") return void 0;
        if (part.indexOf(".") !== -1) {
          if (i !== parts.length - 1 || compression !== -1 && right.length === 0 || !isIPv4(part)) return void 0;
          hextetCount += 2;
          continue;
        }
        if (!isHextet(part)) return void 0;
        parts[i] = parseInt(part, 16).toString(16);
        hextetCount++;
      }
      if (compression === -1) {
        if (hextetCount !== 8) return void 0;
        return compressIPv6ZeroRun(parts);
      }
      if (hextetCount >= 8) return void 0;
      const expanded = parts.slice(0, left.length);
      for (let i = hextetCount; i < 8; i++) expanded.push("0");
      for (let i = left.length; i < parts.length; i++) expanded.push(parts[i]);
      return compressIPv6ZeroRun(expanded);
    }
    function normalizeIPv6(host) {
      const bracketed = host[0] === "[" && host[host.length - 1] === "]";
      const hasBracket = host[0] === "[" || host[host.length - 1] === "]";
      if (hasBracket && !bracketed) return { host, isIPV6: false, error: true };
      let input = bracketed ? host.slice(1, -1) : host;
      if (bracketed && isIPvFuture(input)) {
        input = input.toLowerCase();
        return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true };
      }
      if (findToken(input, ":") < 2) {
        return { host, isIPV6: false, error: bracketed };
      }
      let zoneIdentifier = "";
      const zoneSeparator = input.indexOf("%");
      if (zoneSeparator !== -1) {
        const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === "%25" ? 3 : 1;
        zoneIdentifier = input.slice(zoneSeparator + separatorLength);
        if (!isZoneIdentifier(zoneIdentifier)) return { host, isIPV6: false, error: true };
        input = input.slice(0, zoneSeparator);
      }
      const address = normalizeIPv6Address(input);
      if (address === void 0) return { host, isIPV6: false, error: true };
      return {
        host: address + (zoneIdentifier ? "%" + zoneIdentifier : ""),
        escapedHost: address + (zoneIdentifier ? "%25" + zoneIdentifier : ""),
        isIPV6: true
      };
    }
    function findToken(str2, token) {
      let ind = 0;
      for (let i = 0; i < str2.length; i++) {
        if (str2[i] === token) ind++;
      }
      return ind;
    }
    function removeDotSegments(path) {
      let input = path;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function serializePathEncoding(input, pathNoScheme = false) {
      let output = "";
      let firstSegment = pathNoScheme && input[0] !== "/";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (ch === "/") {
          firstSegment = false;
        }
        if (isPathCharacter(ch) && (ch !== ":" || !firstSegment)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeComponent(input, isAllowed) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (isAllowed(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeUserinfo(input) {
      return encodeComponent(input, isUserinfoCharacter);
    }
    function encodeQuery(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function encodeFragment(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function isEscapeSafe(cp) {
      return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp === 42 || cp === 43 || cp === 45 || cp === 46 || cp === 47 || cp === 64 || cp === 95;
    }
    function normalizeQueryFragmentEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isQueryFragmentCharacter(ch)) {
          output += ch;
        } else {
          const code = input.charCodeAt(i);
          if (code < 128) {
            output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
          } else if (code < 55296 || code > 57343) {
            output += percentEncodeNonAscii(code);
          } else if (code <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(encodeUserinfo(component.userinfo));
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = component.host;
        if (!isIPv4(host)) {
          let ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
            host = normalizePercentEncoding(host, true);
            ipV6res = normalizeIPv6(host);
          }
          if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        const port = String(component.port);
        if (!isPort(port)) {
          throw new TypeError("URI port is malformed.");
        }
        uriTokens.push(":");
        uriTokens.push(port);
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      serializePathEncoding,
      normalizeQueryFragmentEncoding,
      encodeUserinfo,
      encodeQuery,
      encodeFragment,
      escapePreservingEscapes,
      removeDotSegments,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const queryIndex = wsComponent.resourceName.indexOf("?");
        const path = queryIndex === -1 ? wsComponent.resourceName : wsComponent.resourceName.slice(0, queryIndex);
        wsComponent.path = path && path !== "/" ? path : void 0;
        wsComponent.query = queryIndex === -1 ? void 0 : wsComponent.resourceName.slice(queryIndex + 1);
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches && matches[0] === urnComponent.path) {
        const scheme = options.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options.nid}:${nss}`;
      options.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/.pnpm/fast-uri@3.1.8/node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    var VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u;
    var MALFORMED_SCHEME_ERROR = "URI scheme is malformed.";
    function decodeValidScheme(scheme) {
      const decodedScheme = unescape(String(scheme));
      if (!VALID_SCHEME.test(decodedScheme)) {
        throw new TypeError(MALFORMED_SCHEME_ERROR);
      }
      return decodedScheme;
    }
    function normalize(uri, options) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse3(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve19(baseURI, relativeURI, options) {
      const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
      const {
        parsed: baseParsed,
        malformedAuthorityOrPort: baseMalformed,
        malformedPercentEncoding: baseMalformedPercentEncoding,
        malformedSchemeSpecific: baseMalformedSchemeSpecific,
        malformedHost: baseMalformedHost,
        malformedScheme: baseMalformedScheme
      } = parseWithStatus(baseURI, schemelessOptions);
      const {
        parsed: relativeParsed,
        malformedAuthorityOrPort: relativeMalformed,
        malformedPercentEncoding: relativeMalformedPercentEncoding,
        malformedSchemeSpecific: relativeMalformedSchemeSpecific,
        malformedHost: relativeMalformedHost,
        malformedScheme: relativeMalformedScheme
      } = parseWithStatus(relativeURI, schemelessOptions);
      if (baseMalformed || relativeMalformed || baseMalformedPercentEncoding || relativeMalformedPercentEncoding || baseMalformedSchemeSpecific || relativeMalformedSchemeSpecific || baseMalformedHost || relativeMalformedHost || baseMalformedScheme || relativeMalformedScheme) {
        throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
      }
      const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
      const resolvedSchemeHandler = getSchemeHandler(options && options.scheme || resolved.scheme);
      const resolvedHost = resolved.host;
      const resolvedHostIsIP = resolvedHost !== void 0 && resolvedHost !== "" && (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6);
      canonicalizeHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP);
      const encodedASCIIHost = resolvedHost && resolvedHost.indexOf("%") !== -1 && !new RegExp("\\P{ASCII}", "u").test(resolvedHost);
      if (resolved.error && !encodedASCIIHost) {
        throw new Error(resolved.error);
      }
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base, relative13, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse3(serialize(base, options), options);
        relative13 = parse3(serialize(relative13, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative13.scheme) {
        target.scheme = relative13.scheme;
        target.userinfo = relative13.userinfo;
        target.host = relative13.host;
        target.port = relative13.port;
        target.path = removeDotSegments(relative13.path || "");
        target.query = relative13.query;
      } else {
        if (relative13.userinfo !== void 0 || relative13.host !== void 0 || relative13.port !== void 0) {
          target.userinfo = relative13.userinfo;
          target.host = relative13.host;
          target.port = relative13.port;
          target.path = removeDotSegments(relative13.path || "");
          target.query = relative13.query;
        } else {
          if (!relative13.path) {
            target.path = base.path;
            if (relative13.query !== void 0) {
              target.query = relative13.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative13.path[0] === "/") {
              target.path = removeDotSegments(relative13.path);
            } else {
              if ((base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0) && !base.path) {
                target.path = "/" + relative13.path;
              } else if (!base.path) {
                target.path = relative13.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative13.path;
              }
              target.path = removeDotSegments(target.path);
            }
            target.query = relative13.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative13.fragment;
      return target;
    }
    function equal(uriA, uriB, options) {
      const normalizedA = normalizeComparableURI(uriA, options);
      const normalizedB = normalizeComparableURI(uriB, options);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA === normalizedB;
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options = Object.assign({}, opts);
      const uriTokens = [];
      if (component.scheme) {
        component.scheme = decodeValidScheme(component.scheme);
      }
      const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options);
      const hasAuthority = component.userinfo !== void 0 || component.host !== void 0 || component.port !== void 0;
      const pathNoScheme = !options.skipEscape && component.scheme === void 0 && !hasAuthority;
      if (component.path !== void 0) {
        if (!options.skipEscape) {
          component.path = serializePathEncoding(component.path, pathNoScheme);
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options.reference !== "suffix" && component.scheme) {
        component.scheme = decodeValidScheme(component.scheme);
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = removeDotSegments(s);
        }
        if (pathNoScheme) {
          s = serializePathEncoding(s, true);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", encodeQuery(component.query));
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", encodeFragment(component.fragment));
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
    var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
    function getParseError(parsed, matches) {
      if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function hasMalformedPercentEncoding(component) {
      if (component === void 0) return false;
      let percent = component.indexOf("%");
      while (percent !== -1) {
        if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
          return true;
        }
        percent = component.indexOf("%", percent + 3);
      }
      return false;
    }
    function isIPLiteral(host) {
      return host[0] === "[" && host[host.length - 1] === "]";
    }
    function hasMalformedComponentPercentEncoding(matches) {
      const host = matches[4];
      return hasMalformedPercentEncoding(matches[3]) || host !== void 0 && !isIPLiteral(host) && hasMalformedPercentEncoding(host) || hasMalformedPercentEncoding(matches[6]) || hasMalformedPercentEncoding(matches[7]) || hasMalformedPercentEncoding(matches[8]);
    }
    function canonicalizeHost(parsed, options, schemeHandler, isIP) {
      if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport) && parsed.host && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
        try {
          parsed.host = new URL("http://" + parsed.host).hostname;
        } catch (e) {
          parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
          return true;
        }
      }
      return false;
    }
    function parseWithStatus(uri, opts) {
      const options = Object.assign({}, opts);
      const parsed = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let malformedPercentEncoding = false;
      let malformedSchemeSpecific = false;
      let malformedHost = false;
      let malformedIPLiteral = false;
      let malformedScheme = false;
      let isIP = false;
      if (options.reference === "suffix") {
        if (options.scheme) {
          uri = options.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const authorityMatch = uri.match(AUTHORITY_PREFIX);
      if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
        parsed.error = "URI authority must not contain a literal backslash.";
        malformedAuthorityOrPort = true;
      }
      const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
      if (introducerMatch !== null) {
        const region = introducerMatch[1];
        const normalizedRegion = region.replace(/[\t\n\r]/g, "");
        if (normalizedRegion.length >= 2) {
          if (normalizedRegion.slice(0, 2) !== "//") {
            parsed.error = parsed.error || "URI authority must not contain a literal backslash.";
            malformedAuthorityOrPort = true;
          } else if (region.length !== normalizedRegion.length) {
            parsed.error = parsed.error || "URI authority introducer must not contain whitespace.";
            malformedAuthorityOrPort = true;
          }
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed.scheme = matches[1];
        parsed.userinfo = matches[3];
        parsed.host = matches[4];
        parsed.port = parseInt(matches[5], 10);
        parsed.path = matches[6] || "";
        parsed.query = matches[7];
        parsed.fragment = matches[8];
        if (parsed.scheme !== void 0) {
          const decodedScheme = unescape(parsed.scheme);
          if (VALID_SCHEME.test(decodedScheme)) {
            parsed.scheme = decodedScheme.toLowerCase();
          } else {
            parsed.error = parsed.error || MALFORMED_SCHEME_ERROR;
            malformedScheme = true;
          }
        }
        malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches);
        if (malformedPercentEncoding) {
          parsed.error = parsed.error || "URI contains malformed percent-encoding.";
        }
        if (isNaN(parsed.port)) {
          parsed.port = matches[5];
        }
        const parseError = getParseError(parsed, matches);
        if (parseError !== void 0) {
          parsed.error = parsed.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed.host) {
          const ipv4result = isIPv4(parsed.host);
          if (ipv4result === false) {
            const bracketedIPLiteral = isIPLiteral(parsed.host);
            const hasIPLiteralBracket = parsed.host.indexOf("[") !== -1 || parsed.host.indexOf("]") !== -1;
            const ipv6result = normalizeIPv6(parsed.host);
            isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true;
            malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true);
            parsed.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase();
            if (malformedIPLiteral) {
              parsed.error = parsed.error || "URI host is malformed.";
              malformedAuthorityOrPort = true;
            }
          } else {
            isIP = true;
          }
        }
        if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
          parsed.reference = "same-document";
        } else if (parsed.scheme === void 0) {
          parsed.reference = "relative";
        } else if (parsed.fragment === void 0) {
          parsed.reference = "absolute";
        } else {
          parsed.reference = "uri";
        }
        if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
          parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
        if (!malformedIPLiteral) {
          malformedHost = canonicalizeHost(parsed, options, schemeHandler, isIP);
        }
        if (uri.indexOf("%") !== -1 && parsed.host !== void 0 && !malformedIPLiteral) {
          let host = isIP ? parsed.host : normalizePercentEncoding(parsed.host, true);
          if (!isIP) {
            host = normalizePercentEncoding(host.toLowerCase());
          }
          parsed.host = reescapeHostDelimiters(host, isIP);
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (parsed.path) {
            parsed.path = normalizePathEncoding(parsed.path);
          }
          if (parsed.query) {
            parsed.query = normalizeQueryFragmentEncoding(parsed.query);
          }
          if (parsed.fragment) {
            parsed.fragment = normalizeQueryFragmentEncoding(parsed.fragment);
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed, options);
          if (schemeHandler === SCHEMES.urn && parsed.nid === void 0) {
            malformedSchemeSpecific = true;
          }
        }
      } else {
        parsed.error = parsed.error || "URI can not be parsed.";
      }
      return { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme };
    }
    function parse3(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed, opts),
        malformedAuthorityOrPort,
        malformedPercentEncoding,
        malformedSchemeSpecific,
        malformedHost,
        malformedScheme
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri !== "string" && typeof uri !== "object") {
        return void 0;
      }
      let value;
      try {
        value = typeof uri === "string" ? uri : serialize(uri, opts);
      } catch {
        return void 0;
      }
      const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts);
      return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? void 0 : normalized;
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve: resolve19,
      resolveComponent,
      equal,
      serialize,
      parse: parse3
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str2, flags) => new RegExp(str2, flags);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv2 = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = /* @__PURE__ */ Object.create(null);
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines: lines2 } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines: lines2 });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema)) {
          for (const sch of schema)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema === "object") {
          const { schemaId } = this.opts;
          id = schema[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
          return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
          const message2 = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message2);
          else
            throw new Error(message2);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments)
            keywords = keywords[seg];
          for (const key in rules) {
            const rule = rules[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema = keywords[key];
            if ($data && schema)
              keywords[key] = schemaOrData(schema);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
          id = schema[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv2.ValidationError = validation_error_1.default;
    Ajv2.MissingRefError = ref_error_1.default;
    exports.default = Ajv2;
    function checkOptions(checkOpts, options, msg, log = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
          this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
          this.addFormat(name, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema) {
      return { anyOf: [schema, $dataRef] };
    }
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source) {
        const errs = (0, codegen_1._)`${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str2) {
      const len = str2.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str2.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str2.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var util_1 = require_util();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
          const { regExp } = it.opts.code;
          const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
          const valid = gen.let("valid");
          gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
          cxt.fail$data((0, codegen_1._)`!${valid}`);
        } else {
          const regExp = (0, code_1.usePattern)(cxt, schema);
          cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
          return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || schema && typeof schema == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
          return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count2 = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count2)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count2) {
          gen.code((0, codegen_1._)`${count2}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count2} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count2} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count2} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema === false) {
            deleteAdditional(key);
            return;
          }
          if (schema === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
      params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema = it.schema[keyword];
      return schema !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema);
    }
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required }) {
            return Array.isArray(required) && required.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv2 = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv2;
    module.exports = exports = Ajv2;
    module.exports.Ajv = Ajv2;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv2;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity2.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity2.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity2.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity2.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity2.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity2.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity2.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity2.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity2.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line3, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line3.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines2 = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity2.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity2.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines2.push(`%TAG ${handle} ${prefix}`);
        }
        return lines2.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity2.isScalar(ref.node) || identity2.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity2.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity2 = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity2.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count: count2, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count2);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity2.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity2.isAlias(node) || identity2.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity2.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity2.isCollection(node)) {
        let count2 = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count2)
            count2 = c;
        }
        return count2;
      } else if (identity2.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity2.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity2.isDocument(value))
        value = value.contents;
      if (identity2.isNode(value))
        return value;
      if (identity2.isPair(value)) {
        const map = ctx.schema[identity2.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity2.MAP] : Symbol.iterator in Object(value) ? schema[identity2.SEQ] : schema[identity2.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity2 = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity2.isNode(it) || identity2.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity2.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity2.isScalar(node) ? node.value : node;
        else
          return identity2.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity2.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity2.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity2.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str2) => str2.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str2, indent, comment) => str2.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str2.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold2 = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold2 === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold2])
            res += `${text[fold2]}\\`;
          res += `
${indent}${text.slice(fold2 + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str2) => /^(%|---|\.\.\.)/m.test(str2);
    function lineLengthOverLimit(str2, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str2.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str2[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str2 = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str2 += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str2 += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str2 += "\\0";
                    break;
                  case "0007":
                    str2 += "\\a";
                    break;
                  case "000b":
                    str2 += "\\v";
                    break;
                  case "001b":
                    str2 += "\\e";
                    break;
                  case "0085":
                    str2 += "\\N";
                    break;
                  case "00a0":
                    str2 += "\\_";
                    break;
                  case "2028":
                    str2 += "\\L";
                    break;
                  case "2029":
                    str2 += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str2 += "\\x" + code.substr(2);
                    else
                      str2 += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str2 += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str2 += "\n";
                  i += 2;
                }
                str2 += indent;
                if (json[i + 2] === " ")
                  str2 += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str2 = start ? str2 + json.slice(start) : json;
      return implicitKey ? str2 : foldFlowLines.foldFlowLines(str2, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str2 = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str2);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str2 : foldFlowLines.foldFlowLines(str2, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity2 = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity2.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity2.isScalar(node) || identity2.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify4(item, ctx, onComment, onChompKeep) {
      if (identity2.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity2.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity2.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str2 = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity2.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str2;
      return identity2.isScalar(node) || str2[0] === "{" || str2[0] === "[" ? `${props} ${str2}` : `${props}
${ctx.indent}${str2}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify4;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var stringify4 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity2.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity2.isCollection(key) || !identity2.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity2.isCollection(key) || (identity2.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str2 = stringify4.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str2.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str2 === "" ? "?" : explicitKey ? `? ${str2}` : str2;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str2 = `? ${str2}`;
        if (keyComment && !keyCommentDone) {
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str2;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
        str2 = `? ${str2}
${indent}:`;
      } else {
        str2 = `${str2}:`;
        if (keyComment)
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity2.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity2.isScalar(value))
        ctx.indentAtStart = str2.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity2.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify4.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity2.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow2 = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow2) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str2 += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str2;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge2 = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge2.identify(key) || identity2.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge2.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge2.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity2.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity2.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity2.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge2;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge2 = require_merge();
    var stringify4 = require_stringify();
    var identity2 = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity2.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge2.isMergeKey(ctx, key))
        merge2.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity2.isNode(key) && ctx?.doc) {
        const strCtx = stringify4.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity2 = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity2.isNode(key))
          key = key.clone(schema);
        if (identity2.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var stringify4 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow2 = ctx.inFlow ?? collection.flow;
      const stringify5 = flow2 ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify5(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines2 = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity2.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines2.push("");
          addCommentBefore(ctx, lines2, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines2.push("");
            addCommentBefore(ctx, lines2, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str3 = stringify4.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str3 += stringifyComment.lineComment(str3, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines2.push(blockItemPrefix + str3);
      }
      let str2;
      if (lines2.length === 0) {
        str2 = flowChars.start + flowChars.end;
      } else {
        str2 = lines2[0];
        for (let i = 1; i < lines2.length; ++i) {
          const line3 = lines2[i];
          str2 += line3 ? `
${indent}${line3}` : "\n";
        }
      }
      if (comment) {
        str2 += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str2;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines2 = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity2.isNode(item)) {
          if (item.spaceBefore)
            lines2.push("");
          addCommentBefore(ctx, lines2, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines2.push("");
            addCommentBefore(ctx, lines2, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity2.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str2 = stringify4.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines2.length > linesAtValue || str2.includes("\n"));
        if (i < items.length - 1) {
          str2 += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines2.reduce((sum, line3) => sum + line3.length + 2, 2) + (str2.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str2 += ",";
          }
        }
        if (comment)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment));
        lines2.push(str2);
        linesAtValue = lines2.length;
      }
      const { start, end } = flowChars;
      if (lines2.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines2.reduce((sum, line3) => sum + line3.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str2 = start;
          for (const line3 of lines2)
            str2 += line3 ? `
${indentStep}${indent}${line3}` : "\n";
          return `${str2}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines2.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines2, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines2.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity2.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity2.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity2.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity2.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add2 = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add2(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add2(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity2.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity2.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity2.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity2.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity2.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity2.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity2.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity2.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity2.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity2.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str2) => str2,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str2) => new Scalar.Scalar(str2[0] === "t" || str2[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str2) => str2.slice(-3).toLowerCase() === "nan" ? NaN : str2[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str2) => parseFloat(str2),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str2) {
        const node = new Scalar.Scalar(parseFloat(str2));
        const dot = str2.indexOf(".");
        if (dot !== -1 && str2[str2.length - 1] === "0")
          node.minFractionDigits = str2.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str2, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str2) : parseInt(str2.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str2) => str2,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str2) => str2 === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str2, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str2) : parseInt(str2, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str2) => parseFloat(str2),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str2, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str2)}`);
        return str2;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str2 = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str2.length);
          for (let i = 0; i < str2.length; ++i)
            buffer[i] = str2.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str2;
        if (typeof node_buffer.Buffer === "function") {
          str2 = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str2 = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str2.length / lineWidth);
          const lines2 = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines2[i] = str2.substr(o, lineWidth);
          }
          str2 = lines2.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str2 }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity2.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity2.isPair(item))
            continue;
          else if (identity2.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity2.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity2.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity2.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str2) => str2.slice(-3).toLowerCase() === "nan" ? NaN : str2[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str2) => parseFloat(str2.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str2) {
        const node = new Scalar.Scalar(parseFloat(str2.replace(/_/g, "")));
        const dot = str2.indexOf(".");
        if (dot !== -1) {
          const f = str2.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str2, offset, radix, { intAsBigInt }) {
      const sign = str2[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str2 = str2.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str2 = `0b${str2}`;
            break;
          case 8:
            str2 = `0o${str2}`;
            break;
          case 16:
            str2 = `0x${str2}`;
            break;
        }
        const n2 = BigInt(str2);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str2, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str2 = value.toString(radix);
        return value < 0 ? "-" + prefix + str2.substr(1) : prefix + str2;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity2.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity2.isPair(pair) ? identity2.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity2.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str2, asBigInt) {
      const sign = str2[0];
      const parts = sign === "-" || sign === "+" ? str2.substring(1) : str2;
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str2, _onError, { intAsBigInt }) => parseSexagesimal(str2, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str2) => parseSexagesimal(str2, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str2) {
        const match = str2.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day2, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day2, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge2 = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge2.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge2 = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge2.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge2.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge2.merge) ? schemaTags.concat(merge2.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge2.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge: merge2, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge2);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity2.MAP, { value: map.map });
        Object.defineProperty(this, identity2.SCALAR, { value: string.string });
        Object.defineProperty(this, identity2.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var stringify4 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines2 = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines2.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines2.push("---");
      const ctx = stringify4.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines2.length !== 1)
          lines2.unshift("");
        const cs = commentString(doc.commentBefore);
        lines2.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity2.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines2.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines2.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify4.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines2[lines2.length - 1] === "---") {
          lines2[lines2.length - 1] = `--- ${body}`;
        } else
          lines2.push(body);
      } else {
        lines2.push(stringify4.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines2.push("...");
            lines2.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines2.push(`... ${cs}`);
          }
        } else {
          lines2.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines2[lines2.length - 1] !== "")
            lines2.push("");
          lines2.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines2.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity2.NODE_TYPE]: { value: identity2.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity2.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow: flow2, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow2 && identity2.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity2.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity2.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity2.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity2.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity2.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count: count2, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count2);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity2.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/errors.js
var require_errors2 = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message2) {
        super();
        this.name = name;
        this.code = code;
        this.message = message2;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message2) {
        super("YAMLParseError", pos, code, message2);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message2) {
        super("YAMLWarning", pos, code, message2);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line: line3, col } = error.linePos[0];
      error.message += ` at line ${line3}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line3 - 1], lc.lineStarts[line3]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line3 > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line3 - 2], lc.lineStarts[line3 - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count2 = 1;
        const end = error.linePos[1];
        if (end?.line === line3 && end.col > col) {
          count2 = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count2);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow: flow2, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow2 && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow2 ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow2) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow2}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity2.isScalar(a) && identity2.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep: sep10, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep10?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep10) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep10 ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep10, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep10 = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep10 + cb;
              sep10 = "";
              break;
            }
            case "newline":
              if (comment)
                sep10 += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep: sep10, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep10?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep10 && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity2.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep10 && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep10, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep10 ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep10)
                for (const st of sep10) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep10, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message2 = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message2);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity2.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines2 = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines2.length;
      for (let i = lines2.length - 1; i >= 0; --i) {
        const content = lines2[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines2.length > 0 ? "\n".repeat(Math.max(1, lines2.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines2[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message2 = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message2);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message2 = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message2);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines2.length - 1; i >= chompStart; --i) {
        if (lines2[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep10 = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines2[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines2[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message2 = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message2);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep10 + indent.slice(trimIndent) + content;
          sep10 = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep10 === " ")
            sep10 = "\n";
          else if (!prevMoreIndented && sep10 === "\n")
            sep10 = "\n\n";
          value += sep10 + indent.slice(trimIndent) + content;
          sep10 = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep10 === "\n")
            value += "\n";
          else
            sep10 = "\n";
        } else {
          value += sep10 + content;
          sep10 = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines2.length; ++i)
            value += "\n" + lines2[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message2 = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message2);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message2 = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message2);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines2 = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines2.push([split[i], split[i + 1]]);
      return lines2;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line3 = /(.*?)\r?\n/sy;
      let match = line3.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep10 = " ";
      let pos = line3.lastIndex;
      while (match = line3.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep10 === "\n")
            res += sep10;
          else
            sep10 = "\n";
        } else {
          res += sep10 + lm;
          sep10 = " ";
        }
        pos = line3.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep10 + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold: fold2, offset } = foldNewline(source, i);
          res += fold2;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw2 = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw2}`);
            res += raw2;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold2 = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold2 += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold2)
        fold2 = " ";
      return { fold: fold2, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw2 = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw2}`);
        return raw2;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity2.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity2.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity2.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity2.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity2.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity2.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity2.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message2 = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message2);
          }
          break;
        default: {
          const message2 = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message2);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity2.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors2();
    var identity2 = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message2, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message2));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message2));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity2.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity2.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message2, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message2, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors2();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message2) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message2);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message2);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context2) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context2;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context2.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context2 = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context2;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify4 = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep: sep10, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep10)
        for (const st of sep10)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify4;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line3 = this.getLine();
        if (line3 === null)
          return this.setNext("stream");
        if (line3[0] === cst.BOM) {
          yield* this.pushCount(1);
          line3 = line3.substring(1);
        }
        if (line3[0] === "%") {
          let dirEnd = line3.length;
          let cs = line3.indexOf("#");
          while (cs !== -1) {
            const ch = line3[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line3.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line3[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line3.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line3.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line3 = this.getLine();
        if (line3 === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line3[n]) {
          case "#":
            yield* this.pushCount(line3.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line3.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line3 = this.getLine();
        if (line3 === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line3[0] !== "#" || indent === 0 && (line3.startsWith("---") || line3.startsWith("...")) && isEmpty(line3[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line3[0] === "]" || line3[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line3[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line3[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line3.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list2, type) {
      for (let i = 0; i < list2.length; ++i)
        if (list2[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list2) {
      for (let i = 0; i < list2.length; ++i) {
        switch (list2[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message2 = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message: message2, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message2 = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message: message2 };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep10;
          if (scalar.end) {
            sep10 = scalar.end;
            sep10.push(this.sourceToken);
            delete scalar.end;
          } else
            sep10 = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep: sep10 }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep10 = it.sep;
                  sep10.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep: sep10 }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep10 = fc.end.splice(1, fc.end.length);
            sep10.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep: sep10 }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors2();
    var log = require_log();
    var identity2 = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument2(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse3(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument2(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify4(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity2.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse3;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument2;
    exports.stringify = stringify4;
  }
});

// node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors2();
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity2.isAlias;
    exports.isCollection = identity2.isCollection;
    exports.isDocument = identity2.isDocument;
    exports.isMap = identity2.isMap;
    exports.isNode = identity2.isNode;
    exports.isPair = identity2.isPair;
    exports.isScalar = identity2.isScalar;
    exports.isSeq = identity2.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// scripts/cli.ts
import { parseArgs as parseArgs2 } from "node:util";
import { execFile, spawnSync as spawnSync2 } from "node:child_process";
import { existsSync as existsSync41, readFileSync as readFileSync26 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { relative as relative12, resolve as resolve18 } from "node:path";
import { fileURLToPath } from "node:url";

// core/concept-pages.ts
import { existsSync as existsSync2, readdirSync as readdirSync2, readFileSync } from "node:fs";
import { join as join3 } from "node:path";

// core/concept-text.ts
function topicOf(request) {
  return request.topic ?? request.name;
}

// core/errors.ts
var NexusError = class extends Error {
  status;
  constructor(message2, status = 400) {
    super(message2);
    this.name = "NexusError";
    this.status = status;
  }
};

// core/paths.ts
import { existsSync, statSync, readdirSync } from "node:fs";
import { dirname as dirname2, join as join2 } from "node:path";

// core/fs-guard.ts
import { lstatSync, readlinkSync, realpathSync } from "node:fs";
import { basename, dirname, join, parse, relative, resolve, sep } from "node:path";
var fold = (p, platform = process.platform) => platform === "win32" ? p.toLowerCase() : p;
var isInside = (parent, child, platform = process.platform) => {
  const p = fold(parent, platform);
  const c = fold(child, platform);
  return c === p || c.startsWith(p.endsWith(sep) ? p : p + sep);
};
var fsCode = (e) => e instanceof Error && typeof e.code === "string" ? String(e.code) : null;
var driveOf = (p) => /^([a-z]):/i.exec(p)?.[1]?.toUpperCase() ?? null;
function linkTextAllowed(text, drive) {
  const letter = /^(?:[\\/]{2}\?[\\/])?([a-z]):/i.exec(text)?.[1];
  if (letter !== void 0) return drive !== null && letter.toUpperCase() === drive.toUpperCase();
  return !/^([\\/]{2}|\\\?\?\\)/.test(text);
}
var absent = (e) => fsCode(e) === "ENOENT" || fsCode(e) === "ENOTDIR";
function linkRefusal(from, path, drive = driveOf(resolve(from)), seen = /* @__PURE__ */ new Set(), depth = 0) {
  if (depth > 16) return { why: "too-many" };
  const full = resolve(path);
  let base = resolve(from);
  if (!isInside(base, full)) base = parse(full).root;
  let cur = base;
  for (const seg of relative(base, full).split(sep).filter(Boolean)) {
    cur = join(cur, seg);
    let link2;
    let parent;
    try {
      if (!lstatSync(cur).isSymbolicLink()) continue;
      link2 = readlinkSync(cur);
      if (!linkTextAllowed(link2, drive)) return { why: "outside" };
      parent = realpathSync.native(dirname(cur));
    } catch (e) {
      if (absent(e)) return null;
      return { why: "unchecked", code: fsCode(e) ?? "unreadable" };
    }
    const key = fold(`${parent}${sep}${basename(cur)}`);
    if (seen.has(key)) continue;
    seen.add(key);
    const target = resolve(parent, link2);
    const inner = linkRefusal(parse(target).root, target, drive, seen, depth + 1);
    if (inner !== null) return inner;
  }
  return null;
}
function pathRefusal(path, from) {
  const full = resolve(path);
  const drive = driveOf(full);
  if (!linkTextAllowed(full, drive)) return { why: "outside" };
  return linkRefusal(from ?? parse(full).root, full, from === null ? drive : driveOf(resolve(from)));
}
function refusalText(r) {
  if (r.why === "outside") return "a link leads to a network, device or other-drive path; not followed";
  if (r.why === "too-many") return "leads through too many links; not read";
  return `can't be checked for links (${r.code}); not read`;
}

// core/paths.ts
var BUILD_DIR = ".build";
function isDir(p) {
  return existsSync(p) && statSync(p).isDirectory();
}
function findBuildRoot(start) {
  let dir = start;
  for (; ; ) {
    if (isDir(join2(dir, BUILD_DIR))) return dir;
    const parent = dirname2(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
function findRepoRoot(start) {
  let dir = start;
  for (; ; ) {
    if (isDir(join2(dir, BUILD_DIR)) || existsSync(join2(dir, ".git"))) return dir;
    const parent = dirname2(dir);
    if (parent === dir) return start;
    dir = parent;
  }
}
function buildPath(root, name, ...parts) {
  return join2(root, BUILD_DIR, name, ...parts);
}
function listBuilds(root) {
  const dir = join2(root, BUILD_DIR);
  if (linkRefusal(root, dir) !== null || !isDir(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name).sort();
}
function resolveBuild(root, requested) {
  const builds = listBuilds(root);
  if (requested) {
    if (!builds.includes(requested)) throw new NexusError(`No build named "${requested}"`, 404);
    return requested;
  }
  if (builds.length === 1) return builds[0];
  if (builds.length === 0) throw new NexusError("No build in this checkout. Start one with `nexus new <name>`.", 404);
  throw new NexusError(`This checkout has several builds (${builds.join(", ")}); pass --build <name>.`);
}

// core/concept-pages.ts
function requests(root, build) {
  const dir = join3(root, BUILD_DIR, build, "gates");
  if (!existsSync2(dir)) return [];
  const out = [];
  let files;
  try {
    files = readdirSync2(dir);
  } catch (e) {
    throw new NexusError(`Can't read ${dir}: ${e.message}`);
  }
  for (const f of files) {
    if (!f.endsWith(".json") || f.endsWith(".answers.json")) continue;
    try {
      const r = JSON.parse(readFileSync(join3(dir, f), "utf8"));
      if (typeof r === "object" && r !== null && !Array.isArray(r)) out.push(r);
    } catch {
    }
  }
  return out;
}
function openedPages(root, build) {
  return requests(root, build).flatMap(
    (r) => (Array.isArray(r.options) ? r.options : []).filter((o) => typeof o?.page === "string").map((o) => ({ page: o.page, title: String(r.title ?? r.name ?? ""), gate: String(r.name ?? "") }))
  );
}
function buildTopics(root, build) {
  const topics = requests(root, build).filter((r) => r.type === "concept-pick" && typeof r.name === "string").map(topicOf);
  return [...new Set(topics)].sort();
}

// core/build.ts
import { existsSync as existsSync4, mkdirSync as mkdirSync2, readdirSync as readdirSync4, readFileSync as readFileSync3, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join5 } from "node:path";

// core/decommission/paths.ts
var DECISIONS_LOG = "docs/governance/decisions.json";
var ISSUES_LOG = "docs/governance/issues.json";
var RULE_NOTES = "docs/governance/rules";
var BUILD_ATTRIBUTES = ".build/.gitattributes";
function decommissionGateName(build) {
  return `decommission-${build}`;
}
var roundOf = (name, build) => {
  const m = new RegExp(`^decommission-${build.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:-([2-9]|[1-9][0-9]+))?$`).exec(name);
  return m ? Number(m[1] ?? 1) : 0;
};
function isDecommissionGate(name, build) {
  return roundOf(name, build) > 0;
}
function currentDecommissionGate(gates, build) {
  return gates.reduce((best, g) => roundOf(g, build) > roundOf(best, build) ? g : best, decommissionGateName(build));
}
function archiveDir(build) {
  return `docs/superpowers/archive/${build}`;
}
function reportDraft(build) {
  return `documents/reports/${build} final report.md`;
}
function buildRecordPath(build) {
  return `docs/governance/builds/${build}.md`;
}

// core/names.ts
var NAME_PATTERN = "^(?=.*[a-z]{3})[a-z][a-z0-9]*(?:-[a-z0-9]+)*$";
var NAME_RE = new RegExp(NAME_PATTERN, "u");
var NAME_RULE = 'use lowercase letters and numbers, starting with a letter, in words joined by hyphens, with at least three letters in a row somewhere (for example "scope", "phase-2" or "relay-rebuild"); bare codes like "p1" or "d01" are not allowed';
function isReadableName(value) {
  return typeof value === "string" && value.length <= 64 && NAME_RE.test(value);
}
function assertReadableName(value, what = "name") {
  if (!isReadableName(value)) {
    throw new NexusError(`${what} "${String(value)}" is not a readable name: ${NAME_RULE}`);
  }
}
function duplicateNames(items) {
  const seen = /* @__PURE__ */ new Set();
  const repeated = /* @__PURE__ */ new Set();
  for (const item of items) (seen.has(item.name) ? repeated : seen).add(item.name);
  return [...repeated];
}
var MAX_PHASE_NAME = 48;
function finishGatePattern(phase, ending = "") {
  const escaped = phase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^finish-${escaped}(?:-(?:[2-9]|[1-9][0-9]+))?${ending}$`);
}
var MAX_BUILD_NAME = MAX_PHASE_NAME;
function assertBuildName(value) {
  assertReadableName(value, "build name");
  if (value.length > MAX_BUILD_NAME) {
    throw new NexusError(`Build names are at most ${MAX_BUILD_NAME} characters, so its decommission gate's name fits. Pick a shorter one.`);
  }
}
function assertPhaseName(value) {
  assertReadableName(value, "phase name");
  if (value.length > MAX_PHASE_NAME) {
    throw new NexusError(`Phase names are at most ${MAX_PHASE_NAME} characters, so the finish gate's name fits. Pass a shorter one with --phase.`);
  }
}

// schemas/defs.schema.json
var defs_schema_default = {
  $id: "urn:nexus:schema:defs",
  definitions: {
    name: {
      type: "string",
      maxLength: 64,
      pattern: "^(?=.*[a-z]{3})[a-z][a-z0-9]*(?:-[a-z0-9]+)*$",
      description: "Readable name: lowercase letters and numbers, starting with a letter, in words joined by hyphens, with at least three letters in a row."
    },
    time: {
      type: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2}(\\.\\d+)?)?(Z|[+-]\\d{2}:\\d{2})$",
      description: "ISO 8601 time with Z or an explicit offset; nexus writes UTC."
    }
  }
};

// schemas/log-entry.schema.json
var log_entry_schema_default = {
  $id: "urn:nexus:schema:log-entry",
  title: "Log entry",
  description: "One entry in any of the four logs.",
  type: "object",
  required: ["name", "text", "status", "source", "time"],
  additionalProperties: false,
  properties: {
    phase: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The phase it belongs to; nexus fills it in." },
    name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "Unique within its log." },
    text: { type: "string", minLength: 1, description: "The entry itself, in one sentence." },
    status: { type: "string", description: "Allowed values depend on the log (table below)." },
    source: { type: "string", minLength: 1, description: 'Where it came from: "chat 11:20", "scope gate", a test.' },
    quote: { type: "string", description: "Optional words from the source." },
    note: { type: "string", description: "Optional short note." },
    commit: { type: "string", description: "Optional commit hash, mainly for the change log." },
    raisedBy: { enum: ["user", "claude", "agent"], description: "Who raised it: the user, the agent running the build, or a helper agent (a subagent, advisor or workflow). Required for guardrails." },
    task: { type: "string", pattern: "^t-[0-9a-f]{8}$", description: "The plan task this entry came from, set by `nexus ledger import`." },
    topic: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The concept topic a live-mode refinement belongs to; Concepts \u203A Chosen lists it." },
    time: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When it was recorded." }
  }
};

// schemas/build.schema.json
var build_schema_default = {
  $id: "urn:nexus:schema:build",
  title: "Build",
  description: "The build's identity, stage and gate bookkeeping.",
  type: "object",
  required: ["name", "stage", "branch", "summary", "created", "gates"],
  additionalProperties: false,
  dependencies: { phase: ["phases"], phases: ["phase"] },
  properties: {
    name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "Same as the folder name." },
    stage: { enum: ["planning", "plan", "build", "close-out"], description: "Where the build is." },
    branch: { type: "string", minLength: 1, description: "The git branch the build lives on." },
    summary: { type: "string", description: "One line on what the build delivers." },
    created: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the build started." },
    phase: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The current phase. Builds made before phases have neither field and read as one phase named after the build." },
    phases: {
      type: "array",
      minItems: 1,
      description: "Every phase so far, in order. The stage belongs to the last one.",
      items: {
        type: "object",
        required: ["name", "branch", "started", "finished"],
        additionalProperties: false,
        properties: {
          name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The phase's name; also names its finish gate." },
          branch: { type: "string", minLength: 1, description: "The git branch the phase works on." },
          started: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the phase started." },
          finished: { anyOf: [{ $ref: "urn:nexus:schema:defs#/definitions/time" }, { type: "null" }], description: "When the phase finished, or null while it is active." }
        }
      }
    },
    gates: {
      type: "object",
      description: "Every gate opened, by gate name.",
      propertyNames: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      additionalProperties: {
        type: "object",
        required: ["opened", "read"],
        additionalProperties: false,
        properties: {
          opened: { $ref: "urn:nexus:schema:defs#/definitions/time" },
          read: { anyOf: [{ $ref: "urn:nexus:schema:defs#/definitions/time" }, { type: "null" }] }
        }
      }
    }
  }
};

// schemas/decisions.schema.json
var decisions_schema_default = {
  $id: "urn:nexus:schema:decisions",
  title: "Decision log",
  description: "logs/decisions.json: settled items, accepted or declined.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["accepted", "declined"] } } }
        ]
      }
    }
  }
};

// schemas/issues.schema.json
var issues_schema_default = {
  $id: "urn:nexus:schema:issues",
  title: "Issues log",
  description: "logs/issues.json: problems found during the build.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["open", "addressed", "closed"] } } }
        ]
      }
    }
  }
};

// schemas/changes.schema.json
var changes_schema_default = {
  $id: "urn:nexus:schema:changes",
  title: "Change log",
  description: "logs/changes.json: changes to scope or plan, each ideally with its commit.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["applied", "reverted"] } } }
        ]
      }
    }
  }
};

// schemas/questions.schema.json
var questions_schema_default = {
  $id: "urn:nexus:schema:questions",
  title: "Open questions",
  description: "logs/questions.json: items still exploring or under research. Planning items start here.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["exploring", "research", "answered"] } } }
        ]
      }
    }
  }
};

// schemas/guardrails.schema.json
var guardrails_schema_default = {
  $id: "urn:nexus:schema:guardrails",
  title: "Guardrails",
  description: "logs/guardrails.json: this build's proposed guardrails and assumptions. Whether one is accepted comes only from the answers to guardrail gates, never from this file.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["proposed", "withdrawn"] } }, required: ["raisedBy"] }
        ]
      }
    }
  }
};

// schemas/gate-request.schema.json
var gate_request_schema_default = {
  $id: "urn:nexus:schema:gate-request",
  title: "Gate request",
  description: "Written by the agent. mark-list and review need items, concept-pick needs options (2+), approve has neither.",
  type: "object",
  required: ["name", "type", "title", "why", "opened"],
  additionalProperties: false,
  properties: {
    phase: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The phase it belongs to; nexus fills it in." },
    step: {
      enum: ["guardrails", "scope", "spec", "plan", "finish", "decommission"],
      description: "Which standard step this gate is: one of a phase's five, or decommission, after a build's last phase. The cockpit files the gate under that tab; nexus checks the gate fits the step."
    },
    name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "Same as the file name." },
    type: { enum: ["mark-list", "concept-pick", "approve", "review"], description: "What the user does. A review lives in .nexus/reviews/ and opens with nexus review open." },
    title: { type: "string", minLength: 1, description: "Shown as the gate's heading." },
    why: { type: "string", minLength: 1, description: "One line on what to do and why." },
    topic: {
      $ref: "urn:nexus:schema:defs#/definitions/name",
      description: "concept-pick only: the question this round belongs to. Gates with the same topic are its rounds, in the order they opened."
    },
    opened: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the gate opened." },
    items: {
      type: "array",
      minItems: 1,
      description: "mark-list and review rows.",
      items: {
        type: "object",
        required: ["name", "text"],
        additionalProperties: false,
        properties: {
          name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "Unique within the gate." },
          text: { type: "string", minLength: 1, description: "The point to mark." },
          source: { type: "string", description: 'Where it came from, e.g. "chat 11:20".' },
          quote: { type: "string", description: "Shown when the user opens the row." },
          conflicts: {
            type: "array",
            minItems: 1,
            items: { type: "string", minLength: 1 },
            description: "Accepted items, guardrails or documents this row conflicts with. The cockpit shows them on the row."
          },
          item: { type: "string", pattern: "^[0-9a-f]{12}$", description: "review only: the inventory id of the item the row is about." },
          target: { type: "string", minLength: 1, description: "review only: the item's location, exactly as the inventory lists it." },
          retire: { const: true, description: "guardrails gates only: accepting the row retires the accepted guardrail it names." }
        }
      }
    },
    options: {
      type: "array",
      minItems: 2,
      description: "concept-pick choices.",
      items: {
        type: "object",
        required: ["name", "label", "page"],
        additionalProperties: false,
        properties: {
          name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "Unique within the gate." },
          label: { type: "string", minLength: 1, description: "The option's title." },
          source: { enum: ["self", "impeccable", "superpowers"], description: "What produced the option." },
          page: {
            type: "string",
            pattern: "^(?!.*\\.\\.)concepts/[^\\\\]+\\.html$",
            description: "The concept page, a path inside the build such as concepts/quiet-board.html."
          }
        }
      }
    },
    document: {
      type: "string",
      pattern: "^(?!.*\\.\\.)(documents|notes)/[^\\\\]+\\.md$",
      description: "Optional Markdown document the review is about: shown beside an approve gate, or above a mark-list's rows. A decommission gate's document is the draft final report, in documents/reports/."
    },
    log: {
      enum: ["guardrails"],
      description: "Set on mark-list gates that decide guardrails. Their marks stay in the answers file and decide each guardrail's state; applying them changes no log."
    },
    permit: {
      type: "object",
      required: ["target", "change"],
      additionalProperties: false,
      description: "Approve gates only. Approving lets the agent change one protected file for 30 minutes, until the gate is applied.",
      properties: {
        target: { type: "string", minLength: 1, description: "The protected file, relative to the repo root or absolute, e.g. CLAUDE.md." },
        change: { type: "string", minLength: 1, description: "One sentence on the change, shown above the approve button." }
      }
    }
  },
  allOf: [
    {
      if: { required: ["type"], properties: { type: { const: "mark-list" } } },
      then: { required: ["items"], not: { required: ["options"] } }
    },
    {
      if: { required: ["type"], properties: { type: { const: "concept-pick" } } },
      then: { required: ["options"], not: { required: ["items"] } }
    },
    {
      if: { required: ["type"], properties: { type: { const: "approve" } } },
      then: { not: { anyOf: [{ required: ["items"] }, { required: ["options"] }] } }
    },
    {
      if: { required: ["log"] },
      then: { properties: { type: { const: "mark-list" } } }
    },
    {
      if: { required: ["topic"] },
      then: { properties: { type: { const: "concept-pick" } } }
    },
    {
      if: { required: ["permit"] },
      then: { properties: { type: { const: "approve" } } }
    },
    {
      if: { required: ["type"], properties: { type: { const: "review" } } },
      then: {
        required: ["items"],
        properties: { items: { items: { required: ["item", "target"] } } },
        not: { anyOf: [{ required: ["options"] }, { required: ["step"] }, { required: ["log"] }, { required: ["permit"] }, { required: ["topic"] }, { required: ["document"] }] }
      },
      else: { properties: { items: { items: { not: { anyOf: [{ required: ["item"] }, { required: ["target"] }] } } } } }
    }
  ]
};

// schemas/gate-answers.schema.json
var gate_answers_schema_default = {
  $id: "urn:nexus:schema:gate-answers",
  title: "Gate answers",
  description: "Written only by the cockpit, once per gate. Exactly one of marks, choice, choices, none or decision.",
  type: "object",
  required: ["gate", "submitted"],
  additionalProperties: false,
  properties: {
    gate: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The gate answered." },
    submitted: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "Set by the server." },
    marks: {
      type: "object",
      description: "mark-list: one mark per item name.",
      propertyNames: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      additionalProperties: { enum: ["accepted", "research", "declined"] }
    },
    choice: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "concept-pick: the option name." },
    choices: {
      type: "array",
      minItems: 2,
      uniqueItems: true,
      items: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      description: "concept-pick: combine these options in the next round."
    },
    none: { const: true, description: "concept-pick: none of these; the note says what was missing." },
    decision: { enum: ["approve", "send-back"], description: "approve gates." },
    note: { type: "string", maxLength: 2e3, description: "Optional note from the user." },
    notes: {
      type: "object",
      description: "mark-list only: optional notes from the user, by row name. Applying copies each into the note of the log entry its row creates.",
      propertyNames: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      additionalProperties: { type: "string", minLength: 1, maxLength: 2e3, pattern: "\\S" }
    },
    log: { enum: ["guardrails"], description: "Stamped by the server from the gate request: this gate decided guardrails." },
    texts: {
      type: "object",
      description: "Stamped by the server: each row's text exactly as the user saw it.",
      propertyNames: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      additionalProperties: { type: "string", minLength: 1 }
    },
    permit: {
      type: "object",
      description: "Stamped by the server from an approve gate's permit, exactly as the user saw it.",
      required: ["target", "change"],
      additionalProperties: false,
      properties: {
        target: { type: "string", minLength: 1, description: "The protected file the user approved a change to." },
        change: { type: "string", minLength: 1, description: "The one-sentence change, as the user saw it." }
      }
    },
    targets: {
      type: "object",
      description: "Stamped by the server on review answers: the files each row's mark may change, exactly as the user saw them.",
      propertyNames: { $ref: "urn:nexus:schema:defs#/definitions/name" },
      additionalProperties: { type: "array", minItems: 1, items: { type: "string", minLength: 1 } }
    }
  },
  oneOf: [{ required: ["marks"] }, { required: ["choice"] }, { required: ["choices"] }, { required: ["none"] }, { required: ["decision"] }]
};

// schemas/plan.schema.json
var plan_schema_default = {
  $id: "urn:nexus:schema:plan",
  title: "Plan",
  description: "The tasks of each approved plan, indexed when its plan gate is applied, and the record kept when its run's ledger is imported. Only nexus commands write it.",
  type: "object",
  additionalProperties: false,
  properties: {
    plans: {
      type: "array",
      description: "One entry per approved plan, oldest first. A phase's current plan is its newest entry.",
      items: {
        type: "object",
        required: ["id", "phase", "gate", "document", "title", "indexed", "tasks", "record"],
        additionalProperties: false,
        properties: {
          id: { type: "string", pattern: "^p-[0-9a-f]{8}$", description: "Opaque; never shown." },
          phase: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The phase the plan belongs to." },
          gate: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The plan gate that approved it." },
          document: { type: "string", minLength: 1, description: "The plan document, relative to the build folder." },
          title: { type: "string", minLength: 1, description: "The document's first # heading, or its file name." },
          indexed: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the tasks were indexed." },
          tasks: {
            type: "array",
            description: "The plan's `### Task <N>: <title>` headings, in document order.",
            items: {
              type: "object",
              required: ["id", "number", "title", "steps"],
              additionalProperties: false,
              properties: {
                id: { type: "string", pattern: "^t-[0-9a-f]{8}$", description: "Opaque; never shown." },
                number: { type: "integer", minimum: 1, description: "The plan's task number; only joins ledger lines, never shown." },
                title: { type: "string", minLength: 1, description: "How the task is named everywhere a person reads." },
                steps: { type: "integer", minimum: 0, description: "Checkbox steps under the heading." }
              }
            }
          },
          record: {
            description: "Kept by `nexus ledger import`: each task's outcome when the run's ledger was imported. Null until then.",
            anyOf: [{ type: "null" }, { $ref: "#/definitions/record" }]
          }
        }
      }
    }
  },
  definitions: {
    fixRound: {
      type: "object",
      required: ["round", "addressed", "open", "findings", "commits"],
      additionalProperties: false,
      properties: {
        round: { type: "integer", minimum: 1, description: "The fix round's number, from 1." },
        addressed: { type: "integer", minimum: 0, description: "Findings this round fixed." },
        open: { type: "integer", minimum: 0, description: "Findings still open after it." },
        findings: { type: ["string", "null"], description: "What the round's findings were, as the ledger says." },
        commits: { type: ["string", "null"], description: "The round's commit range." }
      }
    },
    record: {
      type: "object",
      required: ["imported", "ledger", "tasks", "final"],
      additionalProperties: false,
      properties: {
        imported: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When `nexus ledger import` kept this record." },
        ledger: { type: "string", minLength: 1, description: "The ledger it was imported from: relative to the repo root, or absolute when it sits outside it." },
        tasks: {
          description: "Each plan task's outcome, by task ID.",
          type: "object",
          propertyNames: { pattern: "^t-[0-9a-f]{8}$" },
          additionalProperties: {
            type: "object",
            required: ["state", "commits", "parked", "fixRounds"],
            additionalProperties: false,
            properties: {
              state: { enum: ["done", "incomplete"], description: "`done` once the ledger has the task's completion line." },
              commits: { type: ["string", "null"], description: "The commit range on the completion line." },
              note: { type: ["string", "null"], description: "The note on the task's completion line, such as its test command or review result." },
              parked: { type: "integer", minimum: 0, description: "How many findings were parked for later." },
              fixRounds: { type: "array", items: { $ref: "#/definitions/fixRound" }, description: "Each fix round the task's review needed." }
            }
          }
        },
        final: {
          description: "Counts from the final review.",
          type: "object",
          required: ["rulings", "minors"],
          additionalProperties: false,
          properties: {
            rulings: { type: "integer", minimum: 0, description: "Rulings made in the final review." },
            minors: { type: "integer", minimum: 0, description: "Minor findings the final review deferred." }
          }
        }
      }
    }
  }
};

// schemas/phases.schema.json
var phases_schema_default = {
  $id: "urn:nexus:schema:phases",
  title: "Phases",
  description: "The build's planned phases, in order: the list ideation lays out, kept current as phases are added, split, reordered or dropped. The agent edits it; the cockpit's Phases tab shows it, numbering each phase by its place.",
  type: "object",
  required: ["phases"],
  additionalProperties: false,
  properties: {
    phases: {
      type: "array",
      description: "One entry per planned phase, in the order they run.",
      items: {
        type: "object",
        required: ["name", "description"],
        additionalProperties: false,
        properties: {
          name: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "The phase's name, as `nexus phase start` would take it." },
          description: { type: "string", minLength: 1, description: "What the phase delivers, in a sentence or two." }
        }
      }
    }
  }
};

// schemas/config.schema.json
var config_schema_default = {
  $id: "urn:nexus:schema:config",
  title: "Repo config",
  description: "Where the repo's standing rules live, and extra files to protect during a build.",
  type: "object",
  additionalProperties: false,
  properties: {
    staticRules: {
      type: "array",
      items: { type: "string", pattern: "^[^*?]+\\.[mM][dD]$" },
      description: "Markdown files holding the repo's and workspace's standing rules, relative to the repo root or absolute, no globs. The cockpit shows them read-only; nexus never writes them."
    },
    protect: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Extra files to protect during a build: globs relative to the repo root, starting with ~/, or absolute. Added to the defaults; a repo can't remove a default."
    }
  }
};

// schemas/class.schema.json
var class_schema_default = {
  $id: "urn:nexus:schema:class",
  title: "Class note",
  description: "docs/_meta/classes/<name>.md frontmatter: one class of note in a docs vault. The note's body is its template.",
  type: "object",
  additionalProperties: false,
  required: ["class", "name", "division", "folder", "produced", "thing", "statuses", "archive", "required", "optional"],
  properties: {
    class: { const: "class", description: "Class notes are notes of class class." },
    name: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", description: "The name notes use in their class property." },
    division: { enum: ["dev", "data", "governance", "documentation", "design", "superpowers"], description: "One of the six fixed divisions." },
    folder: { type: "string", pattern: "^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$", description: "Where its notes live, under docs/, inside its division." },
    produced: { enum: ["authored", "generated", "log"], description: "How its notes are made." },
    thing: { type: "boolean", description: "True when notes describe something that exists: they need a source, one note per source." },
    statuses: { $ref: "#/definitions/names", description: "Statuses allowed in the live folder; empty means no status." },
    archive: { $ref: "#/definitions/names", description: "Statuses that must sit under governance/archive/." },
    required: { $ref: "#/definitions/names", description: "Extra required properties." },
    optional: { $ref: "#/definitions/names", description: "Extra allowed properties." }
  },
  definitions: {
    names: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$" } }
  }
};

// schemas/tags.schema.json
var tags_schema_default = {
  $id: "urn:nexus:schema:tags",
  title: "Tag vocabulary",
  description: "docs/_meta/tags.md frontmatter: the tags notes may use. The key is vocabulary, because a tags property would tag this file itself.",
  type: "object",
  additionalProperties: false,
  required: ["vocabulary"],
  properties: {
    vocabulary: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z0-9]+([-_/][a-z0-9]+)*$" }, description: "Registered tags, lowercase; / nests." }
  }
};

// schemas/components.schema.json
var components_schema_default = {
  $id: "urn:nexus:schema:components",
  title: "Components",
  description: "docs/_meta/components.md frontmatter: the repo's components. shared is always allowed and isn't listed.",
  type: "object",
  additionalProperties: false,
  required: ["components"],
  properties: {
    components: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", not: { const: "shared" } }, description: "Component names." }
  }
};

// schemas/contract.schema.json
var contract_schema_default = {
  $id: "urn:nexus:schema:contract",
  title: "Vault contract",
  description: "docs/_meta/contract.md frontmatter: the version of the vault standard this vault follows.",
  type: "object",
  additionalProperties: false,
  required: ["contract"],
  properties: {
    contract: { type: "integer", minimum: 1, description: "The contract version." }
  }
};

// schemas/view.schema.json
var view_schema_default = {
  $id: "urn:nexus:schema:view",
  title: "View note",
  description: "A page the cockpit shows from one data file in the repo, declared in docs/_meta/views/. The note's body describes it.",
  type: "object",
  additionalProperties: false,
  required: ["name", "title", "type", "data"],
  properties: {
    name: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", description: "Lowercase words joined by hyphens; the note is <name>.md." },
    title: { type: "string", minLength: 1, maxLength: 80, description: "The tab label in the cockpit." },
    type: { enum: ["table", "markdown", "chart", "gallery"], description: "One of the view types nexus ships." },
    data: { type: "string", minLength: 1, description: "The data file (or, for a gallery, a folder) as a path from the repo root, outside docs/." },
    component: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", description: "A registered component the view belongs to." },
    table: {
      type: "object",
      additionalProperties: false,
      description: "Table options.",
      properties: {
        columns: { type: "array", uniqueItems: true, items: { type: "string", minLength: 1 }, description: "Which columns to show, in order." },
        sort: {
          type: "object",
          additionalProperties: false,
          required: ["column"],
          properties: { column: { type: "string", minLength: 1, description: "The column to sort by, by name." }, dir: { enum: ["asc", "desc"], description: "Ascending unless desc." } },
          description: "The starting sort."
        }
      }
    },
    chart: {
      type: "object",
      additionalProperties: false,
      required: ["kind", "x", "y"],
      description: "Chart options: required for a chart view.",
      properties: {
        kind: { enum: ["bar", "line", "area", "scatter"], description: "The kind of chart." },
        x: { type: "string", minLength: 1, description: "The column along the x-axis." },
        y: { anyOf: [{ type: "string", minLength: 1 }, { type: "array", minItems: 1, items: { type: "string", minLength: 1 } }], description: "The column, or columns, drawn as series." }
      }
    }
  }
};

// schemas/init-answers.schema.json
var init_answers_schema_default = {
  $id: "urn:nexus:schema:init-answers",
  title: "Init answers",
  description: "What nexus init was told when it set the repo up, kept as the record of setup.",
  type: "object",
  additionalProperties: false,
  required: ["answers", "components", "tags", "seeding"],
  properties: {
    answers: { const: 1, description: "The answers file's format version." },
    components: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", not: { const: "shared" } }, description: "The repo's components, written to docs/_meta/components.md." },
    tags: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z0-9]+([-_/][a-z0-9]+)*$" }, description: "Starter tags, written to docs/_meta/tags.md." },
    seeding: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["what", "where"], properties: { what: { type: "string", minLength: 1 }, where: { type: "string", minLength: 1 } } },
      description: "What already exists that the vault should describe: each a what and a where. init never acts on it; /nexus:plan offers it to the repo's first build."
    }
  }
};

// schemas/obsidian-pins.schema.json
var obsidian_pins_schema_default = {
  $id: "urn:nexus:schema:obsidian-pins",
  title: "Pinned Obsidian plugins",
  description: "standard/obsidian/plugins.json: the plugin and theme files nexus init downloads, each pinned by version and SHA-256.",
  type: "object",
  additionalProperties: false,
  required: ["plugins", "theme"],
  definitions: {
    repo: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9_.-]*/[A-Za-z0-9][A-Za-z0-9_.-]*$" },
    file: {
      type: "object",
      additionalProperties: false,
      required: ["name", "sha256"],
      properties: { name: { enum: ["main.js", "manifest.json", "styles.css", "theme.css"] }, sha256: { type: "string", pattern: "^[0-9a-f]{64}$" } }
    }
  },
  properties: {
    plugins: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "version", "repo", "files"],
        properties: {
          id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$" },
          version: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
          repo: { $ref: "#/definitions/repo" },
          files: { type: "array", minItems: 1, items: { $ref: "#/definitions/file" } }
        }
      },
      description: "Each plugin: its id, the release version, the GitHub repo and the hash of each file."
    },
    theme: {
      type: "object",
      additionalProperties: false,
      required: ["name", "version", "repo", "commit", "files"],
      properties: {
        name: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9 _.-]*$" },
        version: { type: "string" },
        repo: { $ref: "#/definitions/repo" },
        commit: { type: "string", pattern: "^[0-9a-f]{40}$" },
        files: { type: "array", minItems: 1, items: { $ref: "#/definitions/file" } }
      },
      description: "The theme: its name, version, GitHub repo, the commit its files come from and the hash of each."
    }
  }
};

// core/schema-files.ts
var SCHEMA_FILES = {
  defs: defs_schema_default,
  "log-entry": log_entry_schema_default,
  build: build_schema_default,
  decisions: decisions_schema_default,
  issues: issues_schema_default,
  changes: changes_schema_default,
  questions: questions_schema_default,
  guardrails: guardrails_schema_default,
  "gate-request": gate_request_schema_default,
  "gate-answers": gate_answers_schema_default,
  plan: plan_schema_default,
  phases: phases_schema_default,
  config: config_schema_default,
  class: class_schema_default,
  tags: tags_schema_default,
  components: components_schema_default,
  contract: contract_schema_default,
  view: view_schema_default,
  "init-answers": init_answers_schema_default,
  "obsidian-pins": obsidian_pins_schema_default
};
var LOG_NAMES = ["decisions", "issues", "changes", "questions", "guardrails"];
function statusesOf(schema) {
  const s = schema;
  const values = s.properties.entries.items.allOf[1]?.properties?.status?.enum;
  if (!values) throw new Error("A log schema is missing its status enum");
  return values;
}
var LOG_STATUSES = {
  decisions: statusesOf(decisions_schema_default),
  issues: statusesOf(issues_schema_default),
  changes: statusesOf(changes_schema_default),
  questions: statusesOf(questions_schema_default),
  guardrails: statusesOf(guardrails_schema_default)
};

// core/schemas.ts
var import_ajv = __toESM(require_ajv(), 1);
var Ajv = import_ajv.default.default;
var compiled = null;
function validators() {
  if (compiled) return compiled;
  const ajv = new Ajv({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
  ajv.addSchema(SCHEMA_FILES.defs);
  ajv.addSchema(SCHEMA_FILES["log-entry"]);
  compiled = {
    build: ajv.compile(SCHEMA_FILES.build),
    decisions: ajv.compile(SCHEMA_FILES.decisions),
    issues: ajv.compile(SCHEMA_FILES.issues),
    changes: ajv.compile(SCHEMA_FILES.changes),
    questions: ajv.compile(SCHEMA_FILES.questions),
    guardrails: ajv.compile(SCHEMA_FILES.guardrails),
    "gate-request": ajv.compile(SCHEMA_FILES["gate-request"]),
    "gate-answers": ajv.compile(SCHEMA_FILES["gate-answers"]),
    plan: ajv.compile(SCHEMA_FILES.plan),
    phases: ajv.compile(SCHEMA_FILES.phases),
    config: ajv.compile(SCHEMA_FILES.config),
    class: ajv.compile(SCHEMA_FILES.class),
    tags: ajv.compile(SCHEMA_FILES.tags),
    components: ajv.compile(SCHEMA_FILES.components),
    contract: ajv.compile(SCHEMA_FILES.contract),
    view: ajv.compile(SCHEMA_FILES.view),
    "init-answers": ajv.compile(SCHEMA_FILES["init-answers"]),
    "obsidian-pins": ajv.compile(SCHEMA_FILES["obsidian-pins"])
  };
  return compiled;
}
function validate(kind, data) {
  const fn = validators()[kind];
  return fn(data) ? [] : describeErrors(fn.errors);
}
function describeErrors(errors) {
  return (errors ?? []).filter((e) => e.keyword !== "if").map((e) => {
    const where = e.instancePath || "(top level)";
    let extra = "";
    if (e.keyword === "enum") extra = ` (${e.params.allowedValues.join(", ")})`;
    if (e.keyword === "additionalProperties") extra = ` ("${e.params.additionalProperty}")`;
    return `${where} ${e.message ?? "is invalid"}${extra}`;
  });
}

// core/store.ts
import { readFileSync as readFileSync2, writeFileSync, mkdirSync, renameSync, existsSync as existsSync3, readdirSync as readdirSync3, statSync as statSync2, rmSync } from "node:fs";
import { basename as basename2, dirname as dirname3, join as join4, relative as relative2, sep as sep2 } from "node:path";

// core/time.ts
function isoNow(date = /* @__PURE__ */ new Date()) {
  return `${date.toISOString().slice(0, 19)}Z`;
}

// core/store.ts
function readJson(file) {
  let text;
  try {
    text = readFileSync2(file, "utf8");
  } catch (e) {
    throw new NexusError(`${basename2(file)} cannot be read: ${e.message}`, 404);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new NexusError(`${basename2(file)} is not valid JSON: ${e.message}`);
  }
}
var LOCKED = /* @__PURE__ */ new Set(["EPERM", "EBUSY", "EACCES"]);
function pause(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
function writeJson(file, data) {
  mkdirSync(dirname3(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}
`, "utf8");
  for (let attempt2 = 0; ; attempt2++) {
    try {
      renameSync(tmp, file);
      return;
    } catch (e) {
      const code = e.code ?? "";
      if (LOCKED.has(code) && attempt2 < 5) {
        pause(40 * (attempt2 + 1));
        continue;
      }
      rmSync(tmp, { force: true });
      throw new NexusError(`Could not save ${basename2(file)} (${code || e.message}). Close any program holding it open and try again.`);
    }
  }
}
function listFiles(buildDir, area) {
  const base = join4(buildDir, area);
  if (!existsSync3(base)) return [];
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync3(dir, { withFileTypes: true })) {
      const p = join4(dir, d.name);
      if (d.isDirectory()) walk(p);
      else if (d.name !== ".gitkeep" && !d.name.endsWith(".tmp")) {
        const st = statSync2(p);
        out.push({ path: relative2(buildDir, p).split(sep2).join("/"), size: st.size, modified: isoNow(st.mtime) });
      }
    }
  };
  walk(base);
  return out.sort((a, b) => b.modified.localeCompare(a.modified) || a.path.localeCompare(b.path));
}

// core/build.ts
var BUILD_FOLDERS = [
  "logs",
  "gates",
  "concepts",
  "documents/plans",
  "documents/specs",
  "documents/audits",
  "documents/reports",
  "notes",
  "files"
];
var STAGES = ["planning", "plan", "build", "close-out"];
function checkNewBuild(root, opts) {
  assertBuildName(opts.name);
  const phase = opts.phase ?? opts.name;
  assertPhaseName(phase);
  if (existsSync4(buildPath(root, opts.name))) throw new NexusError(`A build named "${opts.name}" already exists`, 409);
  const where = recordOf(root, opts.name);
  if (where) throw new NexusError(`A build named ${opts.name} was decommissioned here, and a new one would replace its record in ${where}: pick another name`, 409);
  return { name: opts.name, phase };
}
function recordOf(root, name) {
  if (existsSync4(join5(root, buildRecordPath(name)))) return buildRecordPath(name);
  for (const log of [DECISIONS_LOG, ISSUES_LOG]) {
    if (!existsSync4(join5(root, log))) continue;
    let entries;
    try {
      entries = readJson(join5(root, log))?.entries;
    } catch (e) {
      throw new NexusError(`${log} can't be read, so nexus can't tell whether "${name}" was decommissioned here: ${e.message}`);
    }
    if (Array.isArray(entries) && entries.some((e) => typeof e === "object" && e !== null && e["build"] === name)) return log;
  }
  return null;
}
var BUILD_ATTRIBUTES2 = "* text=auto eol=lf\n";
var OLD_BUILD_ATTRIBUTES = "* text eol=lf\n";
function ensureBuildAttributes(root) {
  const attributes = join5(root, BUILD_DIR, ".gitattributes");
  if (!existsSync4(attributes) || readFileSync3(attributes, "utf8") === OLD_BUILD_ATTRIBUTES) writeFileSync2(attributes, BUILD_ATTRIBUTES2);
}
function createBuild(root, opts) {
  const { phase } = checkNewBuild(root, opts);
  const dir = buildPath(root, opts.name);
  for (const f of BUILD_FOLDERS) mkdirSync2(join5(dir, f), { recursive: true });
  ensureBuildAttributes(root);
  writeBuild(root, {
    name: opts.name,
    stage: "planning",
    branch: opts.branch,
    summary: opts.summary ?? "",
    created: opts.now,
    gates: {},
    phase,
    phases: [{ name: phase, branch: opts.branch, started: opts.now, finished: null }]
  });
  for (const log of LOG_NAMES) writeJson(join5(dir, "logs", `${log}.json`), { entries: [] });
  writeJson(join5(dir, "plan.json"), {});
  for (const f of BUILD_FOLDERS) {
    if (readdirSync4(join5(dir, f)).length === 0) writeFileSync2(join5(dir, f, ".gitkeep"), "");
  }
  return dir;
}
function readBuild(root, name) {
  const file = buildPath(root, name, "build.json");
  if (!existsSync4(file)) throw new NexusError(`No build named "${name}"`, 404);
  const data = readJson(file);
  const errors = validate("build", data);
  if (errors.length) throw new NexusError(`build.json is invalid: ${errors.join("; ")}`);
  const build = data;
  if (build.name !== name) throw new NexusError(`build.json names "${build.name}" but sits in the folder "${name}"`);
  return build;
}
function writeBuild(root, build) {
  const errors = validate("build", build);
  if (errors.length) throw new NexusError(`build.json would be invalid: ${errors.join("; ")}`);
  writeJson(buildPath(root, build.name, "build.json"), build);
}
function setStage(root, name, stage) {
  if (!STAGES.includes(stage)) throw new NexusError(`Stage must be one of: ${STAGES.join(", ")}`);
  const build = readBuild(root, name);
  build.stage = stage;
  writeBuild(root, build);
  return build;
}

// core/decommission/apply.ts
import { existsSync as existsSync21, readdirSync as readdirSync16, rmSync as rmSync5 } from "node:fs";
import { join as join22, resolve as resolve7 } from "node:path";

// core/gates.ts
import { existsSync as existsSync10, readdirSync as readdirSync8 } from "node:fs";
import { join as join9 } from "node:path";

// core/answers.ts
function checkAnswers(request, answers) {
  const out = [];
  if (answers.gate !== request.name) out.push(`answers are for gate "${answers.gate}", not "${request.name}"`);
  if (answers.notes && Object.keys(answers.notes).length) {
    if (request.type !== "mark-list" && request.type !== "review") out.push("row notes are only for mark-list and review gates");
    else {
      const rows = (request.items ?? []).map((i) => i.name);
      const unknown = Object.keys(answers.notes).filter((n) => !rows.includes(n));
      if (unknown.length) out.push(`notes for rows that are not in the gate: ${unknown.join(", ")}`);
    }
  }
  if (request.type !== "concept-pick" && (answers.choices !== void 0 || answers.none !== void 0)) {
    out.push("choices and none are only for concept-pick gates");
  }
  if (request.type === "mark-list" || request.type === "review") {
    const marks = answers.marks;
    if (!marks) return [...out, `a ${request.type} gate needs marks`];
    const names = (request.items ?? []).map((i) => i.name);
    const missing = names.filter((n) => !Object.hasOwn(marks, n));
    const unknown = Object.keys(marks).filter((n) => !names.includes(n));
    if (missing.length) out.push(`every row must be marked; missing: ${missing.join(", ")}`);
    if (unknown.length) out.push(`marks for items that are not in the gate: ${unknown.join(", ")}`);
  } else if (request.type === "concept-pick") {
    const names = (request.options ?? []).map((o) => o.name);
    const given = [answers.choice !== void 0, answers.choices !== void 0, answers.none === true].filter(Boolean).length;
    if (given !== 1) out.push("a concept-pick gate needs exactly one of a choice, choices to combine, or none");
    else if (answers.choice !== void 0 && !names.includes(answers.choice)) out.push(`"${answers.choice}" is not one of the options`);
    else if (answers.choices) {
      const unknown = answers.choices.filter((c) => !names.includes(c));
      if (unknown.length) out.push(`not options in this gate: ${unknown.join(", ")}`);
    } else if (answers.none && !answers.note?.trim()) out.push('"none of these" needs a note saying what was missing');
  } else if (!answers.decision) {
    out.push("an approve gate needs a decision");
  }
  return out;
}

// core/logs.ts
import { existsSync as existsSync5 } from "node:fs";
function assertLogName(value) {
  if (!LOG_NAMES.includes(value)) throw new NexusError(`Log must be one of: ${LOG_NAMES.join(", ")}`);
}
function readLog(root, build, log) {
  const file = buildPath(root, build, "logs", `${log}.json`);
  if (log === "guardrails" && !existsSync5(file)) return { entries: [] };
  const data = readJson(file);
  const errors = validate(log, data);
  if (errors.length) throw new NexusError(`logs/${log}.json is invalid: ${errors.join("; ")}`);
  return data;
}
function writeLog(root, build, log, file) {
  const errors = validate(log, file);
  const dups = duplicateNames(file.entries);
  if (dups.length) errors.push(`duplicate name "${dups.join('", "')}"`);
  if (errors.length) throw new NexusError(`logs/${log}.json would be invalid: ${errors.join("; ")}`);
  writeJson(buildPath(root, build, "logs", `${log}.json`), file);
}
function upsertEntry(file, entry) {
  const entries = [...file.entries];
  const i = entries.findIndex((e) => e.name === entry.name);
  if (i >= 0) entries[i] = entry;
  else entries.push(entry);
  return { entries };
}
function removeEntry(file, name) {
  return { entries: file.entries.filter((e) => e.name !== name) };
}
function assertStatus(log, status) {
  if (!LOG_STATUSES[log].includes(status)) {
    throw new NexusError(`Status for the ${log} log must be one of: ${LOG_STATUSES[log].join(", ")}`);
  }
}
function addEntry(root, build, log, entry) {
  assertLogName(log);
  assertReadableName(entry.name, "entry name");
  assertStatus(log, entry.status);
  const file = readLog(root, build, log);
  if (file.entries.some((e) => e.name === entry.name)) throw new NexusError(`"${entry.name}" is already in the ${log} log`, 409);
  writeLog(root, build, log, upsertEntry(file, entry));
}
function setStatus(root, build, log, name, status) {
  assertLogName(log);
  if (log === "guardrails") {
    throw new NexusError("Guardrail state comes from gate answers in the cockpit. To take back a proposal, use `nexus guardrail withdraw <name>`.");
  }
  assertStatus(log, status);
  const file = readLog(root, build, log);
  const entry = file.entries.find((e) => e.name === name);
  if (!entry) throw new NexusError(`No entry "${name}" in the ${log} log`, 404);
  entry.status = status;
  writeLog(root, build, log, file);
  return entry;
}

// core/phases.ts
import { existsSync as existsSync6, readdirSync as readdirSync5 } from "node:fs";
function currentPhase(build) {
  return build.phase ?? build.name;
}
function phasesOf(build) {
  return build.phases ? build.phases.map((p) => ({ ...p })) : [{ name: build.name, branch: build.branch, started: build.created, finished: null }];
}
function checkPhaseStart(root, name, phase) {
  assertPhaseName(phase);
  const build = readBuild(root, name);
  const current = currentPhase(build);
  if (build.stage !== "close-out") {
    throw new NexusError(`Phase "${current}" is still active (stage ${build.stage}). Finish it first: the user approves its "finish-${current}" gate, then \`nexus stage close-out\`.`, 409);
  }
  if (phasesOf(build).some((p) => p.name === phase)) throw new NexusError(`This build already has a phase named "${phase}"`, 409);
  const gates = buildPath(root, name, "gates");
  const pattern = finishGatePattern(phase, "(?:\\.answers)?\\.json");
  const taken = existsSync6(gates) ? readdirSync5(gates).find((file) => pattern.test(file)) : void 0;
  if (taken) {
    const gate = taken.replace(/(?:\.answers)?\.json$/, "");
    throw new NexusError(`Phase "${phase}" would take "${gate}" as its finish gate, but this build already has a gate by that name. Pick another phase name.`, 409);
  }
  return build;
}
function startPhase(root, name, phase, opts) {
  const build = checkPhaseStart(root, name, phase);
  const phases = phasesOf(build);
  const last = phases.at(-1);
  if (last && last.finished === null) last.finished = opts.now;
  phases.push({ name: phase, branch: opts.branch, started: opts.now, finished: null });
  const next = { ...build, phase, phases, stage: "planning", branch: opts.branch };
  ensureBuildAttributes(root);
  writeBuild(root, next);
  return next;
}

// core/plan.ts
import { randomBytes } from "node:crypto";
import { existsSync as existsSync7, readFileSync as readFileSync4 } from "node:fs";

// core/fences.ts
var FENCE_OPEN = /^( {0,3}(?:[-*+]|\d{1,9}[.)]) +| {0,3})(?:(`{3,})[^`]*|(~{3,}).*)$/;
function fenceTracker() {
  const state = fenceStates();
  return (line3) => state(line3) !== null;
}
function fenceStates() {
  let fence = null;
  return (line3) => {
    if (fence) {
      const close = fence.close.exec(line3)?.[1];
      if (close && close[0] === fence.mark[0] && close.length >= fence.mark.length) {
        fence = null;
        return "close";
      }
      return "inside";
    }
    const opened = FENCE_OPEN.exec(line3);
    const mark = opened?.[2] ?? opened?.[3];
    if (opened && mark) {
      const indent = opened[1]?.length ?? 0;
      fence = { mark, close: new RegExp(`^ {0,${indent + 3}}(\`{3,}|~{3,})\\s*$`) };
      return "open";
    }
    return null;
  };
}

// core/plan.ts
var TASK_HEADING = /^###\s+Task\s+(\d+):\s*(\S.*?)\s*$/;
var STEP_LINE = /^\s*[-*]\s+\[[ xX]\]\s+\*\*Step\b/;
var SECTION = /^#{2,3}\s/;
function parsePlanTasks(markdown) {
  let title = null;
  const tasks = [];
  let current = null;
  const inFence = fenceTracker();
  for (const line3 of markdown.split(/\r?\n/)) {
    if (inFence(line3)) continue;
    if (title === null && /^#\s+\S/.test(line3)) title = line3.replace(/^#\s+/, "").trim();
    const task = TASK_HEADING.exec(line3);
    if (task) {
      current = { number: Number(task[1]), title: task[2] ?? "", steps: 0 };
      tasks.push(current);
      continue;
    }
    if (SECTION.test(line3)) {
      current = null;
      continue;
    }
    if (current && STEP_LINE.test(line3)) current.steps++;
  }
  return { title, tasks };
}
function newId(prefix, taken) {
  for (; ; ) {
    const id = `${prefix}-${randomBytes(4).toString("hex")}`;
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}
function readPlanFile(root, build) {
  const file = buildPath(root, build, "plan.json");
  if (!existsSync7(file)) return {};
  const data = readJson(file);
  const errors = validate("plan", data);
  if (errors.length) throw new NexusError(`plan.json is invalid: ${errors.join("; ")}`);
  return data;
}
function writePlanFile(root, build, file) {
  const errors = validate("plan", file);
  if (errors.length) throw new NexusError(`plan.json would be invalid: ${errors.join("; ")}`);
  writeJson(buildPath(root, build, "plan.json"), file);
}
function takenIds(file) {
  return new Set((file.plans ?? []).flatMap((p) => [p.id, ...p.tasks.map((t) => t.id)]));
}
function indexPlan(root, build, request, now) {
  if (!request.document) throw new NexusError(`Gate "${request.name}" has no document to index`);
  const file = request.document.split("/").at(-1) ?? request.document;
  const plans = readPlanFile(root, build);
  const list2 = plans.plans ?? [];
  if (list2.some((p) => p.gate === request.name)) throw new NexusError(`Gate "${request.name}" is already indexed`, 409);
  const path = buildPath(root, build, request.document);
  if (!existsSync7(path)) return { file, tasks: null };
  const parsed = parsePlanTasks(readFileSync4(path, "utf8"));
  const taken = takenIds(plans);
  const entry = {
    id: newId("p", taken),
    phase: request.phase ?? currentPhase(readBuild(root, build)),
    gate: request.name,
    document: request.document,
    title: parsed.title ?? file,
    indexed: now,
    tasks: parsed.tasks.map((t) => ({ id: newId("t", taken), ...t })),
    record: null
  };
  writePlanFile(root, build, { ...plans, plans: [...list2, entry] });
  return { file, tasks: entry.tasks.length };
}
function planIndexed(root, build, gate) {
  return (readPlanFile(root, build).plans ?? []).some((p) => p.gate === gate);
}
function indexLine(r, gate) {
  if (r.error) return `Couldn't index ${r.file}: ${r.error.replace(/\.+$/, "")}. Run \`nexus plan index${gate ? ` ${gate}` : ""}\` once it's fixed.`;
  if (r.tasks === null) return `${r.file} is missing, so no tasks were indexed.`;
  if (r.tasks === 0) return `${r.file} has no tasks nexus can read; the Plan section will link to it.`;
  return `Indexed ${r.tasks} ${r.tasks === 1 ? "task" : "tasks"} from ${r.file}.`;
}

// core/snapshot.ts
import { existsSync as existsSync9, readdirSync as readdirSync7 } from "node:fs";
import { join as join8 } from "node:path";

// core/guardrails.ts
var RAISED_BY = ["user", "claude", "agent"];
function deriveGuardrails(entries, gates) {
  const answered = gates.flatMap(
    (g) => g.answers?.log === "guardrails" && g.answers.marks && checkAnswers(g.request, g.answers).length === 0 ? [{ gate: g.name, submitted: g.answers.submitted, marks: g.answers.marks, texts: g.answers.texts ?? {}, retire: new Set((g.request.items ?? []).filter((i) => i.retire).map((i) => i.name)) }] : []
  );
  answered.sort((a, b) => Date.parse(a.submitted) - Date.parse(b.submitted));
  return entries.map((entry) => {
    let view = { entry, state: "proposed", gate: null, decided: null };
    for (const a of answered) {
      if (!Object.hasOwn(a.marks, entry.name) || !Object.hasOwn(a.texts, entry.name) || a.texts[entry.name] !== entry.text) continue;
      const mark = a.marks[entry.name];
      if (!mark) continue;
      if (a.retire.has(entry.name)) {
        if (mark === "accepted") view = { entry, state: "retired", gate: a.gate, decided: a.submitted };
        continue;
      }
      view = { entry, state: mark === "research" ? "proposed" : mark, gate: a.gate, decided: a.submitted };
    }
    if (entry.status === "withdrawn" && view.state !== "accepted") return { entry, state: "withdrawn", gate: null, decided: null };
    return view;
  });
}
function proposeGuardrail(root, build, p, now) {
  if (!RAISED_BY.includes(p.raisedBy)) throw new NexusError(`--raised-by must be one of: ${RAISED_BY.join(", ")}`);
  const entry = {
    name: p.name,
    text: p.text,
    status: "proposed",
    source: p.source,
    raisedBy: p.raisedBy,
    time: now,
    ...p.quote ? { quote: p.quote } : {},
    ...p.note ? { note: p.note } : {},
    ...p.phase ? { phase: p.phase } : {}
  };
  addEntry(root, build, "guardrails", entry);
  return entry;
}
function withdrawGuardrail(root, build, name, gates) {
  assertReadableName(name, "guardrail name");
  const file = readLog(root, build, "guardrails");
  const entry = file.entries.find((e) => e.name === name);
  if (!entry) throw new NexusError(`No guardrail "${name}" in this build`, 404);
  const [view] = deriveGuardrails([entry], gates);
  if (view?.state === "retired") throw new NexusError(`"${name}" was retired at ${view.gate ?? "a gate"}; it stays in the record as retired.`, 409);
  if (view?.state === "accepted") {
    throw new NexusError(`"${name}" was accepted at ${view.gate ?? "a gate"}. Only the user can lift it: open a guardrails gate with a retire row for it ("retire": true); accepting that row retires it.`, 409);
  }
  entry.status = "withdrawn";
  writeLog(root, build, "guardrails", file);
  return entry;
}

// core/rules.ts
import { readFileSync as readFileSync5, statSync as statSync3 } from "node:fs";
import { isAbsolute, resolve as resolve2 } from "node:path";

// core/config.ts
import { existsSync as existsSync8 } from "node:fs";
import { join as join6 } from "node:path";
var CONFIG_FILE = ".nexus/config.json";
function readConfig(root) {
  const empty = { staticRules: [], protect: [] };
  const file = join6(root, CONFIG_FILE);
  if (!existsSync8(file)) return { config: empty, problem: null };
  try {
    const data = readJson(file);
    const errors = validate("config", data);
    if (errors.length) return { config: empty, problem: errors.join("; ") };
    const c = data;
    const dotted = (c.protect ?? []).filter((p) => /(^|[\\/])\.\.([\\/]|$)/.test(p));
    const protect = (c.protect ?? []).filter((p) => !dotted.includes(p));
    const problem = dotted.length ? dotted.map((p) => `protect entries can't contain .. (${p}); it is ignored`).join("; ") : null;
    return { config: { staticRules: c.staticRules ?? [], protect }, problem };
  } catch (e) {
    return { config: empty, problem: e.message };
  }
}

// core/rules.ts
var isMarkdownPath = (p) => /\.md$/i.test(p);
var resolveRule = (root, p) => isAbsolute(p) ? p : resolve2(root, p);
function isFile(file) {
  try {
    return statSync3(file, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch {
    return false;
  }
}
function revisionOf(file) {
  try {
    const s = statSync3(file, { throwIfNoEntry: false });
    return s?.isFile() ? `${s.mtimeMs}-${s.size}` : null;
  } catch {
    return null;
  }
}
function ruleFiles(root) {
  const { config, problem } = readConfig(root);
  const rules = config.staticRules.map((path, index) => {
    const file = resolveRule(root, path);
    const missing = !isFile(file);
    return { index, path, problem: missing ? "missing" : null, revision: missing ? null : revisionOf(file) };
  });
  return { rules, problem };
}
function ruleText(root, index) {
  const path = readConfig(root).config.staticRules[index];
  if (path === void 0 || !isMarkdownPath(path)) throw new NexusError("No static rules file at that position", 404);
  const file = resolveRule(root, path);
  if (!isFile(file)) throw new NexusError(`${path} is missing`, 404);
  return readFileSync5(file, "utf8");
}

// core/progress.ts
import { mkdirSync as mkdirSync3, readdirSync as readdirSync6, readFileSync as readFileSync6, statSync as statSync4, writeFileSync as writeFileSync3 } from "node:fs";
import { dirname as dirname4, isAbsolute as isAbsolute2, join as join7, relative as relative3, resolve as resolve3, sep as sep3 } from "node:path";

// core/ledger.ts
function itemOf(line3) {
  const body = line3.replace(/^[-*]\s*/, "");
  const where = /^(Task \d+|Final):\s*/.exec(body);
  const rest = (where ? body.slice(where[0].length) : body).trimStart();
  const minor = /^minor \(deferred\):\s*(.+)$/.exec(rest);
  if (minor?.[1]) return { log: "issues", text: minor[1].trim(), where: where?.[1] ?? null };
  const leadingRuling = /^Ruling(?:\s*\([^)]*\))?:\s*/.exec(rest);
  if (leadingRuling) return { log: "decisions", text: rest.slice(leadingRuling[0].length).trim(), where: where?.[1] ?? null };
  if (/Ruling(?:\s*\([^)]*\))?:/.test(rest)) return { log: "decisions", text: rest, where: where?.[1] ?? null };
  return null;
}
function parseLedger(text) {
  const out = [];
  const inFence = fenceTracker();
  let last = null;
  for (const raw2 of text.split(/\r?\n/)) {
    if (inFence(raw2)) {
      last = null;
      continue;
    }
    const line3 = raw2.trim();
    if (line3.startsWith("|") || line3.startsWith("#")) {
      last = null;
      continue;
    }
    const item = line3 ? itemOf(line3) : null;
    if (item) {
      out.push(item);
      last = item;
    } else if (last && /^ {2,}\S/.test(raw2)) {
      last.text = `${last.text} ${line3}`;
    } else last = null;
  }
  return out;
}
function nameFromText(prefix, text, taken) {
  const words = text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).slice(0, 6);
  let base = [prefix, ...words].join("-");
  while (base.length > 56 && base.includes("-")) base = base.slice(0, base.lastIndexOf("-"));
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
  return name;
}
function importLedger(root, build, text, now, taskFor = () => null) {
  const phase = currentPhase(readBuild(root, build));
  let decisions = readLog(root, build, "decisions");
  let issues = readLog(root, build, "issues");
  const taken = new Set([...decisions.entries, ...issues.entries].map((e) => e.name));
  const result = { rulings: 0, minors: 0, skipped: 0 };
  let decisionsModified = false;
  let issuesModified = false;
  for (const item of parseLedger(text)) {
    const isRuling = item.log === "decisions";
    const file = isRuling ? decisions : issues;
    if (file.entries.some((e) => e.text === item.text && (e.phase === void 0 || e.phase === phase))) {
      result.skipped++;
      continue;
    }
    const prefix = isRuling ? "ruling" : "review";
    const name = nameFromText(prefix, item.text, taken);
    taken.add(name);
    const task = taskFor(item.where);
    const entry = { name, text: item.text, status: isRuling ? "accepted" : "open", source: item.where ? `${prefix} \xB7 ${item.where}` : prefix, time: now, phase, ...task ? { task } : {} };
    if (isRuling) {
      decisions = upsertEntry(decisions, entry);
      result.rulings++;
      decisionsModified = true;
    } else {
      issues = upsertEntry(issues, entry);
      result.minors++;
      issuesModified = true;
    }
  }
  if (decisionsModified) writeLog(root, build, "decisions", decisions);
  if (issuesModified) writeLog(root, build, "issues", issues);
  return result;
}

// core/plan-text.ts
var STATE = {
  pending: "pending",
  "in-progress": "in progress",
  "fix-round": "fix round",
  done: "done",
  incomplete: "not completed",
  unknown: "unknown"
};
function plansOf(file, phase) {
  return (file?.plans ?? []).filter((p) => p.phase === phase);
}
function currentOf(plans) {
  return [...plans].reverse().find((p) => p.tasks.length > 0) ?? plans.at(-1) ?? null;
}
function currentPlanFor(file, phase) {
  return currentOf(plansOf(file, phase));
}
function stateText(p) {
  if (p.state === "done") return p.parked > 0 ? `done \xB7 ${p.parked} parked` : "done";
  const last = p.fixRounds.at(-1);
  if (p.state === "fix-round" && last) return `fix round ${last.round} \xB7 ${last.open} open`;
  return STATE[p.state];
}
function summarize(plan, progress, opts = {}) {
  const states = plan.tasks.map((task) => ({ task, p: progress?.tasks[task.id] }));
  const count2 = (s) => states.filter((x) => (x.p?.state ?? "pending") === s).length;
  const done = count2("done");
  const total = plan.tasks.length;
  const parts = [`${done} of ${total} done`];
  const current = states.filter((x) => x.p?.state === "in-progress" || x.p?.state === "fix-round");
  if (current.length) {
    const named = current.map((x) => {
      const round = x.p?.state === "fix-round" ? x.p.fixRounds.at(-1)?.round : void 0;
      return `${x.task.title}${round ? ` (fix round ${round})` : ""}`;
    });
    parts.push(`in progress: ${named.join(", ")}`);
  }
  const pending = count2("pending");
  if (pending) parts.push(`${pending} pending`);
  const incomplete = count2("incomplete");
  if (incomplete) parts.push(`${incomplete} not completed`);
  const source = progress?.source ?? "none";
  if (source === "none" && total > 0 && pending === total) parts.push("not started");
  const lost = source === "none" && total > 0 && count2("unknown") === total;
  const when = progress?.read && source === "ledger" ? { label: "ledger read", time: progress.read } : progress?.read && source === "record" ? { label: "record kept", time: progress.read } : null;
  const notice = source === "none" && opts.replaced ? "No progress was kept for this plan before it was replaced." : lost ? "This run's ledger wasn't imported, so its progress wasn't kept." : null;
  return { text: parts.join(" \xB7 "), when, notice, done, total };
}

// core/progress.ts
var LEDGER_DIR = [".superpowers", "sdd"];
var FIRST_LINE = /^#\s*SDD ledger\s*[—-]\s*plan:\s*(.+?)\s*$/;
var COMPLETE = /^Task (\d+): complete \(commits ([0-9a-f]{4,40}\.\.[0-9a-f]{4,40})(?:,\s*([^)]*))?\)/;
var FIX_ROUND = /^Task (\d+): fix round (\d+)\/\d+ \((\d+) addressed, (\d+) open(?:\s*[—-]\s*(.*?))?(?:;\s*commits ([0-9a-f]{4,40}\.\.[0-9a-f]{4,40}))?\)\s*$/;
var PARKED = /^Task (\d+): parked\s*[—-]\s*(.+)$/;
var PARKED_PART = /(^|,)\s*(\d+) parked\s*(?=,|$)/;
var PARKED_TEXT = /^parked\s*[—-]\s*/;
function normalise(root, path) {
  let p = path.trim().replace(/\\/g, "/");
  const msys = /^\/([a-zA-Z])\//.exec(p);
  if (msys && /^[a-zA-Z]:[\\/]/.test(root)) p = `${msys[1] ?? ""}:/${p.slice(3)}`;
  return relative3(root, resolve3(root, p)).replace(/\\/g, "/").replace(/^(\.\/)+/, "").toLowerCase();
}
function firstLinePlan(text, root) {
  const first = /\S[^\r\n]*/.exec(text)?.[0] ?? "";
  const named = FIRST_LINE.exec(first.trim())?.[1];
  return named ? normalise(root, named) : null;
}
function ledgerPlanPaths(text, marker, root) {
  const named = [firstLinePlan(text, root), marker?.trim() ? normalise(root, marker) : null];
  return [...new Set(named.filter((n) => n !== null))];
}
function planDocPath(build, plan) {
  return `${BUILD_DIR}/${build}/${plan.document}`.toLowerCase();
}
function findLedgers(root) {
  const base = join7(root, ...LEDGER_DIR);
  let names;
  if (linkRefusal(root, base) !== null) return [];
  try {
    names = readdirSync6(base, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink() && linkRefusal(root, join7(base, d.name)) === null).map((d) => d.name);
  } catch {
    return [];
  }
  const out = [];
  for (const name of names) {
    const file = join7(base, name, "progress.md");
    try {
      const text = readFileSync6(file, "utf8");
      let marker = null;
      try {
        marker = readFileSync6(join7(base, name, "plan-path"), "utf8");
      } catch {
      }
      out.push({ path: `${LEDGER_DIR.join("/")}/${name}/progress.md`, text, modified: statSync4(file).mtimeMs, plans: ledgerPlanPaths(text, marker, root), named: firstLinePlan(text, root) });
    } catch {
    }
  }
  return out;
}
function ledgerFor(ledgers, build, plan, indexed) {
  const doc = planDocPath(build, plan);
  const matches = (l) => l.named === doc || l.plans.includes(doc) && (l.named === null || !indexed.has(l.named));
  return ledgers.filter(matches).sort((a, b) => b.modified - a.modified)[0] ?? null;
}
function blankProgress() {
  return { state: "pending", commits: null, note: null, parked: 0, fixRounds: [], parkedFindings: [], rulings: [], minors: [] };
}
function readLedgerProgress(text, plan) {
  const tasks = {};
  const byNumber = /* @__PURE__ */ new Map();
  for (const t of plan.tasks) {
    const p = blankProgress();
    tasks[t.id] = p;
    if (!byNumber.has(String(t.number))) byNumber.set(String(t.number), p);
  }
  const done = /* @__PURE__ */ new Set();
  const final = { rulings: [], minors: [] };
  const inFence = fenceTracker();
  for (const raw2 of text.split(/\r?\n/)) {
    if (inFence(raw2)) continue;
    const line3 = raw2.trim();
    if (line3.startsWith("|") || line3.startsWith("#")) continue;
    const body = line3.replace(/^[-*]\s*/, "");
    const complete = COMPLETE.exec(body);
    if (complete) {
      const p = byNumber.get(complete[1] ?? "");
      if (p) {
        p.commits = complete[2] ?? null;
        p.note = (complete[3] ?? "").replace(new RegExp(PARKED_PART, "g"), "").replace(/^\s*,/, "").trim() || null;
        p.parked = Number(PARKED_PART.exec(complete[3] ?? "")?.[2] ?? 0);
        done.add(p);
      }
      continue;
    }
    const round = FIX_ROUND.exec(body);
    if (round) {
      byNumber.get(round[1] ?? "")?.fixRounds.push({ round: Number(round[2]), addressed: Number(round[3]), open: Number(round[4]), findings: round[5]?.trim() || null, commits: round[6] ?? null });
      continue;
    }
    const parked = PARKED.exec(body);
    if (parked) byNumber.get(parked[1] ?? "")?.parkedFindings.push((parked[2] ?? "").trim());
  }
  for (const item of parseLedger(text)) {
    if (item.log === "decisions" && PARKED_TEXT.test(item.text)) continue;
    const target = item.where === "Final" ? final : item.where ? byNumber.get(item.where.replace(/^Task /, "")) : void 0;
    if (!target) continue;
    (item.log === "decisions" ? target.rulings : target.minors).push(item.text);
  }
  const active = (p) => p.fixRounds.length > 0 || p.parkedFindings.length > 0 || p.rulings.length > 0 || p.minors.length > 0;
  const unfinished = plan.tasks.map((t) => tasks[t.id]).filter((p) => p !== void 0 && !done.has(p));
  const anyActive2 = unfinished.some(active);
  for (const t of plan.tasks) {
    const p = tasks[t.id];
    if (!p) continue;
    if (done.has(p)) p.state = "done";
    else if (p.fixRounds.length) p.state = "fix-round";
    else if (active(p) || !anyActive2 && p === unfinished[0]) p.state = "in-progress";
  }
  return { tasks, final };
}
function recordProgress(plan, record3, logs, newest) {
  const tasks = {};
  for (const t of plan.tasks) {
    const r = record3.tasks[t.id];
    const decisions = logs.decisions.filter((e) => e.task === t.id);
    tasks[t.id] = {
      state: r?.state ?? "unknown",
      commits: r?.commits ?? null,
      note: r?.note ?? null,
      parked: r?.parked ?? 0,
      fixRounds: r?.fixRounds ?? [],
      parkedFindings: decisions.filter((e) => PARKED_TEXT.test(e.text)).map((e) => e.text.replace(PARKED_TEXT, "")),
      rulings: decisions.filter((e) => !PARKED_TEXT.test(e.text)).map((e) => e.text),
      minors: logs.issues.filter((e) => e.task === t.id).map((e) => e.text)
    };
  }
  const fromFinal = (e) => newest && e.task === void 0 && e.phase === plan.phase && / · Final$/.test(e.source);
  return { tasks, final: { rulings: logs.decisions.filter(fromFinal).map((e) => e.text), minors: logs.issues.filter(fromFinal).map((e) => e.text) } };
}
function planProgress(root, name, build, file, logs) {
  const plans = file?.plans ?? [];
  if (!plans.length) return {};
  const ledgers = findLedgers(root);
  const indexed = new Set(plans.map((p) => planDocPath(name, p)));
  const out = {};
  for (const [i, plan] of plans.entries()) {
    const superseded = plans.slice(i + 1).some((p) => p.document.toLowerCase() === plan.document.toLowerCase());
    const newest = currentOf(plans.filter((p) => p.phase === plan.phase)) === plan;
    const ledger = superseded ? null : ledgerFor(ledgers, name, plan, indexed);
    if (ledger) {
      out[plan.id] = { source: "ledger", read: isoNow(new Date(ledger.modified)), ledger: ledger.path, ...readLedgerProgress(ledger.text, plan) };
    } else if (plan.record) {
      out[plan.id] = { source: "record", read: plan.record.imported, ledger: plan.record.ledger, ...recordProgress(plan, plan.record, logs, newest) };
    } else {
      const running = build !== null && newest && plan.phase === (build.phase ?? build.name) && build.stage !== "close-out";
      const state = running ? "pending" : "unknown";
      const tasks = {};
      for (const t of plan.tasks) tasks[t.id] = { ...blankProgress(), state };
      out[plan.id] = { source: "none", read: null, ledger: null, tasks, final: { rulings: [], minors: [] } };
    }
  }
  return out;
}
function keepAsBuilt(root, build, ledgerFile, phase) {
  let text;
  try {
    text = readFileSync6(join7(dirname4(ledgerFile), "as-built.md"), "utf8");
  } catch (e) {
    return e.code === "ENOENT" ? {} : { noNotes: e.message };
  }
  const rel = `${BUILD_DIR}/${build}/notes/${phase}-as-built.md`;
  const target = join7(root, rel);
  let current;
  try {
    current = readFileSync6(target, "utf8");
  } catch (e) {
    if (e.code !== "ENOENT") return { noNotes: e.message };
    current = null;
  }
  if (current !== text) {
    mkdirSync3(dirname4(target), { recursive: true });
    writeFileSync3(target, text);
  }
  return { asBuilt: rel };
}
function importRun(root, build, text, ledgerFile, now) {
  let marker;
  try {
    marker = readFileSync6(join7(dirname4(ledgerFile), "plan-path"), "utf8");
  } catch {
    marker = null;
  }
  const targets = ledgerPlanPaths(text, marker, root);
  const buildPhase = currentPhase(readBuild(root, build));
  let file;
  try {
    file = readPlanFile(root, build);
  } catch (e) {
    return { ...importLedger(root, build, text, now), plan: null, done: 0, total: 0, noRecord: e.message, ...keepAsBuilt(root, build, ledgerFile, buildPhase) };
  }
  const plans = file.plans ?? [];
  const named = firstLinePlan(text, root);
  const newestFirst = [...plans].reverse();
  const plan = (named !== null ? newestFirst.find((p) => planDocPath(build, p) === named) : void 0) ?? newestFirst.find((p) => targets.includes(planDocPath(build, p))) ?? null;
  const byNumber = /* @__PURE__ */ new Map();
  for (const t of plan?.tasks ?? []) if (!byNumber.has(String(t.number))) byNumber.set(String(t.number), t.id);
  const logged = importLedger(root, build, text, now, (where) => where?.startsWith("Task ") ? byNumber.get(where.slice(5)) ?? null : null);
  const kept = keepAsBuilt(root, build, ledgerFile, plan?.phase ?? buildPhase);
  if (!plan) return { ...logged, plan: null, done: 0, total: 0, ...kept };
  const live = readLedgerProgress(text, plan);
  const tasks = {};
  for (const t of plan.tasks) {
    const p = live.tasks[t.id];
    tasks[t.id] = { state: p?.state === "done" ? "done" : "incomplete", commits: p?.commits ?? null, note: p?.note ?? null, parked: p?.parked ?? 0, fixRounds: p?.fixRounds ?? [] };
  }
  const rel = relative3(root, ledgerFile);
  const ledgerPath = rel === ".." || rel.startsWith(`..${sep3}`) || isAbsolute2(rel) ? resolve3(ledgerFile).split(sep3).join("/") : rel.split(sep3).join("/");
  const record3 = { imported: now, ledger: ledgerPath, tasks, final: { rulings: live.final.rulings.length, minors: live.final.minors.length } };
  writePlanFile(root, build, { ...file, plans: plans.map((p) => p.id === plan.id ? { ...p, record: record3 } : p) });
  return { ...logged, plan: plan.title, done: Object.values(tasks).filter((r) => r.state === "done").length, total: plan.tasks.length, ...kept };
}

// core/snapshot.ts
var FILE_AREAS = ["documents", "notes", "files", "concepts"];
function readSnapshot(root, name, opts = {}) {
  const dir = buildPath(root, name);
  if (!existsSync9(dir)) throw new NexusError(`No build named "${name}"`, 404);
  const problems = [];
  const load = (rel, kind) => {
    const file = join8(dir, rel);
    if (!existsSync9(file)) {
      problems.push({ file: rel, message: "missing" });
      return null;
    }
    let data;
    try {
      data = readJson(file);
    } catch (e) {
      problems.push({ file: rel, message: e.message });
      return null;
    }
    const errors = validate(kind, data);
    if (errors.length) {
      problems.push({ file: rel, message: errors.join("; ") });
      return null;
    }
    return data;
  };
  const build = load("build.json", "build");
  const logs = {};
  for (const log of LOG_NAMES) {
    if (log === "guardrails" && !existsSync9(join8(dir, "logs", "guardrails.json"))) {
      logs[log] = [];
      continue;
    }
    const entries = load(`logs/${log}.json`, log)?.entries ?? [];
    for (const dup of duplicateNames(entries)) problems.push({ file: `logs/${log}.json`, message: `duplicate name "${dup}"` });
    logs[log] = entries;
  }
  const plan = existsSync9(join8(dir, "plan.json")) ? load("plan.json", "plan") : null;
  const phases = existsSync9(join8(dir, "phases.json")) ? load("phases.json", "phases")?.phases ?? null : null;
  for (const dup of duplicateNames(phases ?? [])) problems.push({ file: "phases.json", message: `duplicate name "${dup}"` });
  const gates = [];
  const gatesDir = join8(dir, "gates");
  const requestFiles = existsSync9(gatesDir) ? readdirSync7(gatesDir).filter((f) => f.endsWith(".json") && !f.endsWith(".answers.json")).sort() : [];
  for (const f of requestFiles) {
    const gate = f.slice(0, -".json".length);
    const request = load(`gates/${f}`, "gate-request");
    if (!request) continue;
    if (request.name !== gate) problems.push({ file: `gates/${f}`, message: `name "${request.name}" does not match the file name` });
    const answersRel = `gates/${gate}.answers.json`;
    const answers = existsSync9(join8(dir, answersRel)) ? load(answersRel, "gate-answers") : null;
    if (answers) for (const message2 of checkAnswers(request, answers)) problems.push({ file: answersRel, message: message2 });
    gates.push({ name: gate, request, answers, read: build?.gates[gate]?.read ?? null });
  }
  const files = {};
  for (const area of FILE_AREAS) files[area] = listFiles(dir, area);
  const rules = ruleFiles(root);
  if (rules.problem) problems.push({ file: ".nexus/config.json", message: rules.problem });
  let progress = {};
  try {
    if (opts.progress !== false) progress = planProgress(root, name, build, plan, { decisions: logs.decisions, issues: logs.issues });
  } catch (e) {
    problems.push({ file: "plan.json", message: e.message });
  }
  return {
    name,
    build,
    logs,
    plan,
    phases,
    planProgress: progress,
    gates,
    guardrails: deriveGuardrails(logs.guardrails, gates),
    rules: rules.rules,
    files,
    problems
  };
}

// core/gates.ts
function approvedPermit(a) {
  return a.decision === "approve" && a.permit ? a.permit : null;
}
function gatePath(root, build, gate, answers = false) {
  return buildPath(root, build, "gates", `${gate}${answers ? ".answers" : ""}.json`);
}
function stepProblem(request) {
  switch (request.step) {
    case "finish": {
      const expected = request.phase ? `finish-${request.phase}` : "finish-<phase>";
      const named = request.phase ? finishGatePattern(request.phase).test(request.name) : request.name.startsWith("finish-");
      return request.type === "approve" && named ? null : `a finish gate is an approve gate named ${expected}, or ${expected}-2, -3, \u2026 once sent back`;
    }
    case "guardrails":
      return request.log === "guardrails" ? null : 'a guardrails gate carries "log": "guardrails"';
    case "scope":
      return request.type === "mark-list" ? null : "a scope gate is a mark-list";
    case "spec":
    case "plan":
      return request.type === "approve" && request.document ? null : `a ${request.step} gate is an approve gate with a document`;
    case "decommission":
      return (request.type === "mark-list" || request.type === "approve") && request.document ? null : "a decommission gate is a mark-list or an approve gate, with a document";
    case void 0:
      return null;
    default: {
      const unreachable = request.step;
      return unreachable;
    }
  }
}
function openGate(root, build, input, now) {
  if (input.type === "review") throw new NexusError(`Gate "${input.name}" is a review: reviews open in .nexus/reviews/ with \`nexus review open\`, not in a build.`);
  const request = { ...input, opened: input.opened ?? now };
  const errors = validate("gate-request", request);
  if (errors.length) throw new NexusError(`Gate request is invalid: ${errors.join("; ")}`);
  const step = stepProblem(request);
  if (step) throw new NexusError(`Gate "${request.name}": ${step}`);
  const b = readBuild(root, build);
  const phase = currentPhase(b);
  if (request.step !== "finish" && finishGatePattern(phase).test(request.name)) {
    throw new NexusError(`Gate "${request.name}": a finish-${phase} name is only for the finish gate; set "step": "finish".`);
  }
  const dups = duplicateNames([...request.items ?? [], ...request.options ?? []]);
  if (dups.length) throw new NexusError(`Gate rows must have unique names; repeated: ${dups.join(", ")}`);
  const retiring = (request.items ?? []).filter((i) => i.retire);
  if (retiring.length && request.log !== "guardrails") throw new NexusError(`Row "${retiring[0]?.name ?? ""}": a retire row belongs on a guardrails gate ("log": "guardrails")`);
  if (retiring.length) {
    const accepted = new Set(readSnapshot(root, build, { progress: false }).guardrails.filter((g) => g.state === "accepted").map((g) => g.entry.name));
    for (const item of retiring) {
      if (!accepted.has(item.name)) throw new NexusError(`Row "${item.name}" retires a guardrail, but "${item.name}" is not an accepted guardrail`);
    }
  }
  if (request.log === "guardrails") {
    const proposed = new Map(readLog(root, build, "guardrails").entries.filter((e) => e.status === "proposed").map((e) => [e.name, e.text]));
    for (const item of request.items ?? []) {
      const text = proposed.get(item.name);
      if (text === void 0) throw new NexusError(`"${item.name}" is not a proposed guardrail. Propose it first with \`nexus guardrail propose\`.`);
      if (text !== item.text) throw new NexusError(`Row "${item.name}" must show the guardrail's text exactly as proposed`);
    }
  }
  for (const o of request.options ?? []) {
    if (!existsSync10(buildPath(root, build, o.page))) throw new NexusError(`Concept page ${o.page} does not exist in the build`);
  }
  if (request.document && !existsSync10(buildPath(root, build, request.document))) {
    throw new NexusError(`Document ${request.document} does not exist in the build`);
  }
  if (existsSync10(gatePath(root, build, request.name, true))) {
    throw new NexusError(`Gate "${request.name}" was already answered. Open a new gate with a new name.`, 409);
  }
  if (existsSync10(gatePath(root, build, request.name))) throw new NexusError(`A gate named "${request.name}" is already open in this build`, 409);
  if (request.type === "concept-pick") {
    const topic = topicOf(request);
    for (const name of Object.keys(b.gates)) {
      if (existsSync10(gatePath(root, build, name, true)) || !existsSync10(gatePath(root, build, name))) continue;
      const earlier = readJson(gatePath(root, build, name));
      if (earlier.type === "concept-pick" && topicOf(earlier) === topic) {
        throw new NexusError(`Round "${name}" on topic "${topic}" is still waiting for the user: ask them to answer it in the cockpit first ("None of these" with a note steers the next round). Every round stays in the record, and decommission needs each one applied.`, 409);
      }
    }
  }
  writeJson(gatePath(root, build, request.name), request);
  b.gates[request.name] = { opened: request.opened, read: null };
  writeBuild(root, b);
  return request;
}
function readGate(root, build, gate) {
  assertReadableName(gate, "gate name");
  const file = gatePath(root, build, gate);
  if (!existsSync10(file)) throw new NexusError(`No gate "${gate}" in this build`, 404);
  const data = readJson(file);
  const errors = validate("gate-request", data);
  if (errors.length) throw new NexusError(`gates/${gate}.json is invalid: ${errors.join("; ")}`);
  return data;
}
function submitAnswers(root, build, gate, body, now) {
  const request = readGate(root, build, gate);
  const phase = currentPhase(readBuild(root, build));
  if (finishGatePattern(phase).test(gate) && (request.step !== "finish" || request.type !== "approve")) {
    throw new NexusError(
      `Gate "${gate}" has a finish name but isn't a finish gate, so it can't be answered. Reopen it as finish-${phase}-2 (or the next number) with "step": "finish".`,
      409
    );
  }
  if (existsSync10(gatePath(root, build, gate, true))) throw new NexusError(`Gate "${gate}" has already been answered`, 409);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new NexusError("Answers must be a JSON object");
  const { log: _log, texts: _texts, permit: _permit, targets: _targets, ...supplied } = body;
  const answers = { ...supplied, gate, submitted: now };
  if (request.log === "guardrails") {
    answers["log"] = "guardrails";
    answers["texts"] = Object.fromEntries((request.items ?? []).map((i) => [i.name, i.text]));
  }
  if (request.type === "approve" && request.permit) answers["permit"] = { target: request.permit.target, change: request.permit.change };
  const errors = validate("gate-answers", answers);
  if (errors.length) throw new NexusError(`Answers are invalid: ${errors.join("; ")}`);
  const problems = checkAnswers(request, answers);
  if (problems.length) throw new NexusError(problems.join("; "));
  writeJson(gatePath(root, build, gate, true), answers);
  return answers;
}
function readAnswers(root, build, gate) {
  const file = gatePath(root, build, gate, true);
  if (!existsSync10(file)) throw new NexusError(`Gate "${gate}" has no answers yet`, 404);
  const data = readJson(file);
  const errors = validate("gate-answers", data);
  if (errors.length) throw new NexusError(`gates/${gate}.answers.json is invalid: ${errors.join("; ")}`);
  return data;
}
function applyAnswers(root, build, gate, now) {
  const request = readGate(root, build, gate);
  const answers = readAnswers(root, build, gate);
  const problems = checkAnswers(request, answers);
  if (problems.length) throw new NexusError(`gates/${gate}.answers.json does not fit the gate: ${problems.join("; ")}`);
  const rowNoteOf = (name) => answers.notes && Object.hasOwn(answers.notes, name) ? answers.notes[name] : void 0;
  let decisions = readLog(root, build, "decisions");
  let questions = readLog(root, build, "questions");
  const summary = { gate, type: request.type, accepted: [], research: [], declined: [], closed: [], reopened: [] };
  if (answers.note) summary.note = answers.note;
  if (answers.notes && Object.keys(answers.notes).length) {
    const inRowOrder = (request.items ?? []).flatMap((item) => {
      const note = rowNoteOf(item.name);
      return note ? [[item.name, note]] : [];
    });
    summary.rowNotes = Object.fromEntries(inRowOrder);
  }
  const source = `${gate} gate`;
  const withNote = answers.note ? { note: answers.note } : {};
  const phaseTag = request.phase ? { phase: request.phase } : {};
  const guardrailGate = request.log === "guardrails";
  if (guardrailGate) summary.log = "guardrails";
  const decommissionGate = request.step === "decommission";
  if (request.type === "mark-list") {
    for (const item of request.items ?? []) {
      const mark = answers.marks?.[item.name];
      if (!mark) continue;
      if (guardrailGate && item.retire) {
        const key = mark === "accepted" ? "retired" : "kept";
        summary[key] = [...summary[key] ?? [], item.name];
        continue;
      }
      summary[mark].push(item.name);
      if (guardrailGate || decommissionGate) continue;
      const rowNote = rowNoteOf(item.name);
      const entry = { name: item.name, text: item.text, status: mark, source, time: answers.submitted, ...item.quote ? { quote: item.quote } : {}, ...rowNote ? { note: rowNote } : {}, ...phaseTag };
      if (mark === "research") {
        if (decisions.entries.some((e) => e.name === item.name)) summary.reopened.push(item.name);
        questions = upsertEntry(questions, entry);
        decisions = removeEntry(decisions, item.name);
      } else {
        if (questions.entries.some((e) => e.name === item.name)) summary.closed.push(item.name);
        decisions = upsertEntry(decisions, entry);
        questions = removeEntry(questions, item.name);
      }
    }
    if (decommissionGate) {
      const marked = ["accepted", "declined", "research"].filter((m) => summary[m].length).map((m) => `${m}: ${summary[m].join(", ")}`);
      decisions = upsertEntry(decisions, { name: gate, text: `${request.title}: ${marked.join("; ") || "nothing marked"}`, status: "accepted", source, time: answers.submitted, ...withNote, ...phaseTag });
    }
  } else if (request.type === "concept-pick") {
    const options = request.options ?? [];
    const label = (n) => options.find((o) => o.name === n)?.label ?? n;
    const topic = topicOf(request);
    const nextRound = `Open the next round on topic "${topic}" with new pages in concepts/${topic}/`;
    const entry = (text, status) => ({ name: gate, text, status, source, time: answers.submitted, ...withNote, ...phaseTag });
    if (answers.choices) {
      const labels = answers.choices.map(label);
      decisions = upsertEntry(decisions, entry(`${request.title}: combine ${labels.join(" + ")}`, "accepted"));
      summary.choices = answers.choices;
      summary.next = `${nextRound}, merging ${labels.join(" and ")}.`;
    } else if (answers.none) {
      decisions = upsertEntry(decisions, entry(`${request.title}: none of these`, "declined"));
      summary.none = true;
      summary.next = `${nextRound}, using the user's note.`;
    } else {
      const option = options.find((o) => o.name === answers.choice);
      if (!option) throw new NexusError(`"${answers.choice}" is not one of the options`);
      decisions = upsertEntry(decisions, entry(`${request.title}: ${option.label}`, "accepted"));
      summary.choice = option.name;
      summary.next = `Topic "${topic}" is settled.`;
    }
  } else {
    const approved = answers.decision === "approve";
    decisions = upsertEntry(decisions, { name: gate, text: `${request.title}: ${approved ? "approved" : "sent back"}`, status: approved ? "accepted" : "declined", source, time: answers.submitted, ...withNote, ...phaseTag });
    if (answers.decision) summary.decision = answers.decision;
  }
  writeLog(root, build, "decisions", decisions);
  writeLog(root, build, "questions", questions);
  const b = readBuild(root, build);
  b.gates[gate] = { opened: b.gates[gate]?.opened ?? request.opened, read: now };
  writeBuild(root, b);
  if (request.step === "plan" && request.type === "approve" && answers.decision === "approve" && request.document) {
    try {
      if (!planIndexed(root, build, gate)) summary.indexed = indexPlan(root, build, request, now);
    } catch (e) {
      summary.indexed = { file: request.document.split("/").at(-1) ?? request.document, tasks: null, error: e instanceof Error ? e.message : String(e) };
    }
  }
  return summary;
}
function indexPlanGate(root, build, gate, now) {
  const request = readGate(root, build, gate);
  if (request.step !== "plan" || request.type !== "approve" || !request.document) {
    throw new NexusError(`Gate "${gate}" isn't a plan gate: an approve gate with "step": "plan" and a document`);
  }
  if (readAnswers(root, build, gate).decision !== "approve") throw new NexusError(`Gate "${gate}" wasn't approved, so its plan isn't the one to track`, 409);
  return indexPlan(root, build, request, now);
}
function summarize2(request, a) {
  let text;
  if (a.marks) {
    const c = { accepted: 0, research: 0, declined: 0 };
    for (const m of Object.values(a.marks)) c[m]++;
    text = `${c.accepted} accepted, ${c.research} research, ${c.declined} declined`;
  } else if (a.choice) {
    const label = request?.options?.find((o) => o.name === a.choice)?.label ?? a.choice;
    text = `picked "${label}"`;
  } else if (a.choices) {
    const label = (n) => request?.options?.find((o) => o.name === n)?.label ?? n;
    text = `combine ${a.choices.map((n) => `"${label(n)}"`).join(" + ")}`;
  } else if (a.none) {
    text = "none of these";
  } else {
    const permit = approvedPermit(a);
    text = permit ? `approved permit for ${permit.target} ("${permit.change}")` : a.decision === "approve" ? "approved" : "sent back";
  }
  const rowNotes = Object.keys(a.notes ?? {}).length;
  if (rowNotes) text += `; ${rowNotes} row ${rowNotes === 1 ? "note" : "notes"}`;
  return a.note ? `${text}; note: "${a.note}"` : text;
}
function unreadAnswers(root) {
  const waiting = [];
  const problems = [];
  for (const name of listBuilds(root)) {
    const gatesDir = buildPath(root, name, "gates");
    if (!existsSync10(gatesDir)) continue;
    const answerFiles = readdirSync8(gatesDir).filter((f) => f.endsWith(".answers.json")).sort();
    if (!answerFiles.length) continue;
    let build = null;
    try {
      build = readBuild(root, name);
    } catch (e) {
      problems.push({ file: `${name}/build.json`, message: e.message });
    }
    for (const f of answerFiles) {
      const gate = f.slice(0, -".answers.json".length);
      let answers;
      try {
        const data = readJson(join9(gatesDir, f));
        const errors = validate("gate-answers", data);
        if (errors.length) throw new Error(errors.join("; "));
        answers = data;
      } catch (e) {
        problems.push({ file: `${name}/gates/${f}`, message: e.message });
        continue;
      }
      const read2 = build?.gates[gate]?.read ?? null;
      if (read2 && Date.parse(answers.submitted) <= Date.parse(read2)) continue;
      let request = null;
      try {
        request = readGate(root, name, gate);
      } catch {
        request = null;
      }
      const permit = approvedPermit(answers);
      waiting.push({ build: name, gate, submitted: answers.submitted, summary: summarize2(request, answers), ...permit ? { permit } : {} });
    }
  }
  return { waiting, problems };
}

// core/git.ts
import { execFileSync } from "node:child_process";
function childEnv(extra) {
  const env = { ...process.env };
  for (const [k, v] of Object.entries(extra ?? {})) {
    if (v === void 0) delete env[k];
    else env[k] = v;
  }
  return env;
}
function raw(cwd, args, opts = {}) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...opts.maxBuffer !== void 0 ? { maxBuffer: opts.maxBuffer } : {},
    env: childEnv(opts.env)
  });
}
function message(e) {
  const stderr = e.stderr;
  const text = typeof stderr === "string" ? stderr.trim() : "";
  return text || e.message;
}
function run(cwd, args, opts) {
  try {
    return raw(cwd, args, opts);
  } catch (e) {
    throw new NexusError(`git ${args[0] ?? ""} failed: ${message(e)}`);
  }
}
function git(cwd, args, opts = {}) {
  return run(cwd, args, opts).trim();
}
function gitTry(cwd, args, opts = {}) {
  try {
    const out = raw(cwd, args, opts);
    return { ok: true, out: opts.raw ? out : out.trim() };
  } catch (e) {
    return { ok: false, err: message(e) };
  }
}
function insideGit(cwd) {
  const r = gitTry(cwd, ["rev-parse", "--is-inside-work-tree"]);
  return r.ok && r.out === "true";
}
function currentBranch(cwd) {
  const r = gitTry(cwd, ["branch", "--show-current"]);
  return r.ok && r.out ? r.out : null;
}
function revParse(cwd, ref) {
  const r = gitTry(cwd, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  return r.ok && r.out ? r.out : null;
}
function fileAddedCommit(cwd, path) {
  const r = gitTry(cwd, ["log", "--diff-filter=A", "--format=%H", "--reverse", "--", path]);
  return r.ok ? r.out.split("\n")[0] || null : null;
}
var under = (path, prefix) => {
  const p = prefix.replace(/\/+$/, "");
  return path === p || path.startsWith(`${p}/`);
};
function dirtyPaths(cwd, except) {
  const parts = run(cwd, ["status", "--porcelain=v1", "-z", "--untracked-files=all"], {}).split("\0");
  const paths = /* @__PURE__ */ new Set();
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i] ?? "";
    if (entry.length < 4) continue;
    paths.add(entry.slice(3));
    if (entry[0] === "R" || entry[0] === "C") {
      i++;
      if (parts[i]) paths.add(parts[i] ?? "");
    }
  }
  return [...paths].filter((p) => !except.some((e) => under(p, e))).sort();
}

// core/harness.ts
var HARNESSES = ["claude-code", "codex", "antigravity"];
var HARNESS_NAMES = { "claude-code": "Claude Code", codex: "Codex", antigravity: "Antigravity" };
function skillCommand(skill, harness = currentHarness()) {
  return `${harness === "codex" ? "$" : "/"}nexus:${skill}`;
}
function currentHarness() {
  const built = typeof __NEXUS_HARNESS__ === "string" ? __NEXUS_HARNESS__ : void 0;
  return HARNESSES.includes(built ?? "") ? built : "claude-code";
}

// core/vault/check.ts
import { readdirSync as readdirSync10, readFileSync as readFileSync8 } from "node:fs";
import { join as join13, relative as relative4, resolve as resolve5 } from "node:path";

// core/vault/frontmatter.ts
var import_yaml = __toESM(require_dist(), 1);
var KEY = /^([^\s:#-][^:]*?)\s*:/;
function readFrontmatter(text) {
  const lines2 = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const keyLines = /* @__PURE__ */ new Map();
  if (lines2[0] !== "---") return { data: null, error: null, body: lines2, bodyLine: 1, keyLines };
  const end = lines2.indexOf("---", 1);
  if (end === -1) return { data: null, error: "the frontmatter has no closing ---", body: [], bodyLine: lines2.length + 1, keyLines };
  const raw2 = lines2.slice(1, end);
  raw2.forEach((line3, i) => {
    const key = KEY.exec(line3)?.[1];
    if (key && !keyLines.has(key)) keyLines.set(key, i + 2);
  });
  const body = lines2.slice(end + 1);
  const bodyLine = end + 2;
  const doc = (0, import_yaml.parseDocument)(raw2.join("\n"));
  if (doc.errors.length > 0) {
    return { data: null, error: (doc.errors[0]?.message ?? "invalid YAML").split("\n")[0] ?? "invalid YAML", body, bodyLine, keyLines };
  }
  const value = doc.toJS();
  if (value === null || value === void 0) return { data: {}, error: null, body, bodyLine, keyLines };
  if (typeof value !== "object" || Array.isArray(value)) {
    return { data: null, error: "the frontmatter is not a set of properties", body, bodyLine, keyLines };
  }
  return { data: value, error: null, body, bodyLine, keyLines };
}

// core/vault/generated.ts
import { createHash } from "node:crypto";
var MARKER_RE = /^<!-- generated by nexus from (.+?) · sha256:([0-9a-f]{64}) · edit the source, not this file -->$/;
function lf(text) {
  return text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
}
function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}
function markerLine(source, hash) {
  return `<!-- generated by nexus from ${source} \xB7 sha256:${hash} \xB7 edit the source, not this file -->`;
}
function withMarker(text, source) {
  const body = lf(text);
  const lines2 = body.split("\n");
  const end = lines2[0] === "---" ? lines2.indexOf("---", 1) : -1;
  lines2.splice(end + 1, 0, markerLine(source, sha256(body)));
  return lines2.join("\n");
}
function readMarker(text) {
  const lines2 = lf(text).split("\n");
  const end = lines2[0] === "---" ? lines2.indexOf("---", 1) : -1;
  const at = end + 1;
  const m = MARKER_RE.exec(lines2[at] ?? "");
  if (!m?.[1] || !m[2]) return null;
  lines2.splice(at, 1);
  return { source: m[1], hash: m[2], actual: sha256(lines2.join("\n")), line: at + 1 };
}

// core/vault/links.ts
import { existsSync as existsSync11 } from "node:fs";
import { join as join10 } from "node:path";
var TYPED_LINKS = ["uses", "feeds", "supersedes", "relates"];
var WIKILINK = /!?\[\[([^\]\n]+)\]\]/g;
var QUOTED_LINK = /^\[\[([^\]\n]+)\]\]$/;
var JS_FENCE = /^ {0,3}(?:`{3,}|~{3,})\s*(?:dataviewjs|datacorejs)\b/;
var INLINE_CODE = /(`+)[^`]*?\1/g;
var INLINE_FIELD = /(?:^|[[(])\s*[\p{L}][\p{L}\p{N}_ -]*::(?:\s|$)/u;
function scanBody(body, firstLine) {
  const fence = fenceStates();
  const scan = { links: [], jsBlocks: [], inlineFields: [] };
  body.forEach((text, i) => {
    const line3 = firstLine + i;
    const state = fence(text);
    if (state === "open" && JS_FENCE.test(text)) scan.jsBlocks.push(line3);
    if (state !== null) return;
    const prose = text.replace(INLINE_CODE, "");
    for (const m of prose.matchAll(WIKILINK)) if (m[1]) scan.links.push({ target: m[1], line: line3 });
    if (INLINE_FIELD.test(prose)) scan.inlineFields.push(line3);
  });
  return scan;
}
function typedLinkValues(value) {
  const items = value === void 0 || value === null ? [] : Array.isArray(value) ? value : [value];
  const links = [];
  let malformed = 0;
  for (const item of items) {
    const inner = typeof item === "string" ? QUOTED_LINK.exec(item.trim())?.[1] : void 0;
    if (inner) links.push(inner);
    else malformed += 1;
  }
  return { links, malformed };
}
function linkPath(inner) {
  return ((inner.split("|")[0] ?? "").split("#")[0] ?? "").trim();
}
function linkFiles(inner) {
  const target = linkPath(inner);
  if (target.toLowerCase().endsWith(".md")) return [target];
  return /\.[A-Za-z0-9]+$/.test(target) ? [`${target}.md`, target] : [`${target}.md`];
}
function linkState(docs, inner) {
  const target = linkPath(inner);
  if (target === "") return "ok";
  if (!target.includes("/")) return "short";
  return linkFiles(inner).some((f) => existsSync11(join10(docs, f))) ? "ok" : "unresolved";
}

// core/vault/registry.ts
import { existsSync as existsSync12, readdirSync as readdirSync9 } from "node:fs";
import { join as join11 } from "node:path";

// core/text-cache.ts
import { readFileSync as readFileSync7, statSync as statSync5 } from "node:fs";
import { resolve as resolve4 } from "node:path";
var cache = /* @__PURE__ */ new Map();
var MAX = 4096;
function cachedText(file) {
  const st = statSync5(file);
  const stamp = `${st.size}:${st.mtimeMs}:${st.ctimeMs}:${st.ino}`;
  const key = resolve4(file);
  const hit = cache.get(key);
  if (hit !== void 0 && hit.stamp === stamp) return hit.text;
  const text = readFileSync7(file, "utf8");
  if (cache.size >= MAX) cache.clear();
  cache.set(key, { stamp, text });
  return text;
}
var cachedRead = ((file) => cachedText(file));

// core/vault/types.ts
var DIVISIONS = ["dev", "data", "governance", "documentation", "design", "superpowers"];
var CONTRACT_VERSION = 3;
function finding(rule, level, file, message2, line3) {
  return line3 === void 0 ? { rule, level, file, message: message2 } : { rule, level, file, line: line3, message: message2 };
}

// core/vault/registry.ts
var META = "_meta";
var VIEWS_DIR = "views";
function isVault(docs) {
  return existsSync12(join11(docs, META, "classes"));
}
function archiveFolder(c) {
  const tail = c.folder === c.division ? "" : c.folder.slice(c.division.length + 1);
  return tail ? `governance/archive/${tail}` : "governance/archive";
}
function classProblem(c, known) {
  const earlier = known.get(c.name);
  if (earlier) return `class "${c.name}" is already defined in ${earlier.file}`;
  if (c.folder !== c.division && !c.folder.startsWith(`${c.division}/`)) return `folder "${c.folder}" isn't inside its division "${c.division}/"`;
  if (c.folder.split("/").includes("assets")) return `folder "${c.folder}" is inside an assets/ folder, which holds files, not notes`;
  if (c.folder === "governance/archive" || c.folder.startsWith("governance/archive/")) {
    return `folder "${c.folder}" is the governance archive, which classes reach through their archive statuses`;
  }
  if (c.archive.length > 0 && c.division !== "governance") return "only governance classes have archive statuses: the archive is governance/archive/";
  const both = c.statuses.find((s) => c.archive.includes(s));
  if (both) return `status "${both}" is both live and archive`;
  return null;
}
function readMetaFile(docs, name, kind, findings) {
  const path = join11(docs, META, name);
  const file = `docs/${META}/${name}`;
  const refused = linkRefusal(docs, path);
  if (refused !== null) {
    findings.push(finding("registry-invalid", "block", file, refusalText(refused), 1));
    return null;
  }
  if (!existsSync12(path)) return null;
  const fm = readFrontmatter(cachedText(path));
  if (fm.error || !fm.data) {
    findings.push(finding("registry-invalid", "block", file, `the frontmatter can't be read: ${fm.error ?? "it has none"}`, 1));
    return null;
  }
  const problems = validate(kind, fm.data);
  if (problems.length) {
    findings.push(finding("registry-invalid", "block", file, `${name} is invalid: ${problems.join("; ")}`, 1));
    return null;
  }
  return fm.data;
}
function viewProblem(d, components) {
  const parts = d.data.replace(/\\/g, "/").split("/").map((s) => s.trimEnd() === ".." ? ".." : s.replace(/[. ]+$/, "")).filter((s) => s !== "" && s !== ".");
  const first = parts[0]?.toLowerCase();
  if (/^([A-Za-z]:|[\\/])/.test(d.data)) return "data is a path from the repo root, not an absolute path";
  if (parts.includes("..")) return "data can't leave the repo: no .. segments";
  if (first === "docs") return "data sits inside docs/: a view's data lives outside the vault";
  if (first === ".git") return "data can't be inside .git/";
  if (d.table && d.type !== "table") return "table options apply only to a table view";
  if (d.chart && d.type !== "chart") return "chart options apply only to a chart view";
  if (d.type === "chart" && !d.chart) return "a chart view names its columns: chart: { kind: bar, x: <column>, y: <column or list> }";
  if (d.component !== void 0 && !components.has(d.component)) return `component "${d.component}" isn't registered in docs/_meta/components.md`;
  return null;
}
function readViews(docs, components, findings, read2) {
  const views = /* @__PURE__ */ new Map();
  const dir = join11(docs, META, VIEWS_DIR);
  const refused = linkRefusal(docs, dir);
  if (refused !== null) {
    findings.push(finding("view-invalid", "block", `docs/${META}/${VIEWS_DIR}`, refusalText(refused), 1));
    return views;
  }
  if (!existsSync12(dir)) return views;
  const names = readdirSync9(dir, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith(".md")).map((d) => d.name);
  for (const name of names.sort()) {
    const file = `docs/${META}/${VIEWS_DIR}/${name}`;
    const bad = (why2) => {
      findings.push(finding("view-invalid", "block", file, why2, 1));
    };
    let text;
    try {
      text = read2(join11(dir, name), "utf8");
    } catch (e) {
      bad(`can't be read: ${e.code ?? "unknown"}`);
      continue;
    }
    const fm = readFrontmatter(text);
    if (fm.error || !fm.data) {
      bad(`the view note's frontmatter can't be read: ${fm.error ?? "it has none"}`);
      continue;
    }
    if (fm.data["type"] === "canvas") {
      bad("canvas isn't a view type: JSON Canvas boards live in the vault, where Obsidian shows them");
      continue;
    }
    const problems = validate("view", fm.data);
    if (problems.length) {
      bad(`the view note is invalid: ${problems.join("; ")}`);
      continue;
    }
    const def = { ...fm.data, description: fm.body.join("\n").trim(), file };
    const why = viewProblem(def, components);
    if (why) {
      bad(why);
      continue;
    }
    const earlier = views.get(def.name);
    if (earlier) {
      bad(`view "${def.name}" is already declared in ${earlier.file}`);
      continue;
    }
    views.set(def.name, def);
    if (name !== `${def.name}.md`) findings.push(finding("view-file-name", "block", file, `the view is named "${def.name}", so its note is ${def.name}.md; rename the file`, 1));
    const refused2 = linkRefusal(join11(docs, ".."), join11(docs, "..", def.data));
    if (refused2 !== null) findings.push(finding("view-data-missing", "warn", file, `${def.data} ${refusalText(refused2)}; the view refuses it`, fm.keyLines.get("data")));
    else if (!existsSync12(join11(docs, "..", def.data))) findings.push(finding("view-data-missing", "warn", file, `${def.data} doesn't exist yet; the view shows an empty state until it does`, fm.keyLines.get("data")));
  }
  return views;
}
function readRegistry(docs, read2 = cachedRead) {
  const findings = [];
  const classes = /* @__PURE__ */ new Map();
  const dir = join11(docs, META, "classes");
  const names = readdirSync9(dir, { withFileTypes: true }).filter((d) => d.isFile() && d.name.endsWith(".md")).map((d) => d.name);
  for (const name of names.sort()) {
    const file = `docs/${META}/classes/${name}`;
    const bad = (why2) => {
      findings.push(finding("registry-invalid", "block", file, why2, 1));
    };
    const fm = readFrontmatter(cachedText(join11(dir, name)));
    if (fm.error || !fm.data) {
      bad(`the class note's frontmatter can't be read: ${fm.error ?? "it has none"}`);
      continue;
    }
    const problems = validate("class", fm.data);
    if (problems.length) {
      bad(`the class note is invalid: ${problems.join("; ")}`);
      continue;
    }
    const d = fm.data;
    const def = {
      name: d.name,
      division: d.division,
      folder: d.folder,
      produced: d.produced,
      thing: d.thing,
      statuses: d.statuses,
      archive: d.archive,
      required: d.required,
      optional: d.optional,
      file
    };
    const why = classProblem(def, classes);
    if (why) {
      bad(why);
      continue;
    }
    classes.set(def.name, def);
    if (name !== `${def.name}.md`) {
      findings.push(finding("class-file-name", "block", file, `the class is named "${def.name}", so its note is ${def.name}.md; rename the file`, 1));
    }
  }
  const tags = readMetaFile(docs, "tags.md", "tags", findings);
  const components = readMetaFile(docs, "components.md", "components", findings);
  const componentSet = new Set(components?.["components"] ?? []);
  const views = readViews(docs, componentSet, findings, read2);
  let contract = null;
  if (linkRefusal(docs, join11(docs, META, "contract.md")) === null && !existsSync12(join11(docs, META, "contract.md"))) {
    findings.push(finding("registry-invalid", "block", `docs/${META}/contract.md`, "docs/_meta/contract.md is missing; it names the contract version the vault follows"));
  } else {
    const c = readMetaFile(docs, "contract.md", "contract", findings);
    if (c) contract = c["contract"];
  }
  return {
    registry: {
      classes,
      tags: new Set(tags?.["vocabulary"] ?? []),
      components: componentSet,
      views,
      contract
    },
    findings
  };
}

// core/vault/rules.ts
var UNIVERSAL = ["class", "component", "source", "status", "build", "tags", ...TYPED_LINKS, "aliases", "cssclasses"];
var under2 = (path, folder) => path.startsWith(`${folder}/`);
var present = (v) => v !== void 0 && v !== null && v !== "";
function noteClass(n, reg) {
  const name = n.fm.data?.["class"];
  return typeof name === "string" ? reg.classes.get(name) : void 0;
}
function checkNote(n, reg, docs) {
  const out = [];
  const at = (key) => n.fm.keyLines.get(key);
  const add2 = (rule, level, message2, line3) => {
    out.push(finding(rule, level, n.file, message2, line3));
  };
  if (n.fm.error) {
    add2("frontmatter-invalid", "block", `the frontmatter can't be read: ${n.fm.error}`, 1);
    return out;
  }
  const data = n.fm.data ?? {};
  if (!present(data["class"])) {
    add2("class-missing", "block", "the note has no class property; every note in the vault names its class", 1);
    return out;
  }
  const cls = noteClass(n, reg);
  if (!cls) {
    add2("class-unknown", "block", `class "${String(data["class"])}" isn't defined in docs/_meta/classes/`, at("class"));
    return out;
  }
  const archived2 = cls.archive.length > 0 && under2(n.rel, archiveFolder(cls));
  if (!archived2) {
    const owner = [...reg.classes.values()].find((o) => o.folder.length > cls.folder.length && under2(o.folder, cls.folder) && under2(n.rel, o.folder));
    if (!under2(n.rel, cls.folder)) add2("folder-wrong", "block", `a ${cls.name} note belongs under docs/${cls.folder}/`, at("class"));
    else if (owner) add2("folder-wrong", "block", `docs/${owner.folder}/ holds ${owner.name} notes; move this ${cls.name} note to docs/${cls.folder}/ outside it`, at("class"));
  }
  const status = data["status"];
  if (cls.statuses.length === 0 && cls.archive.length === 0) {
    if (present(status)) add2("status-invalid", "block", `${cls.name} notes carry no status`, at("status"));
  } else {
    const allowed = archived2 ? cls.archive : cls.statuses;
    if (typeof status !== "string" || !allowed.includes(status)) {
      const move = !archived2 && typeof status === "string" && cls.archive.includes(status) ? ` (${status} notes move to docs/${archiveFolder(cls)}/)` : "";
      const what = present(status) ? `status "${String(status)}" isn't allowed here` : `a ${cls.name} note needs a status`;
      add2("status-invalid", "block", `${what}; use ${allowed.join(", ")}${move}`, at("status"));
    }
  }
  const source = data["source"];
  if (cls.thing && (typeof source !== "string" || source.trim() === "")) {
    add2("source-missing", "block", `${cls.name} notes describe something that exists; add source: naming it`, at("source") ?? at("class"));
  }
  const component = data["component"];
  const choices = [...reg.components, "shared"].join(", ");
  if (!present(component)) {
    if (reg.components.size > 0) add2("component-missing", "block", `name the note's component: ${choices}`, at("class"));
  } else if (component !== "shared" && !(typeof component === "string" && reg.components.has(component))) {
    add2("component-unknown", "block", `component "${String(component)}" isn't listed in docs/_meta/components.md; use ${choices}`, at("component"));
  }
  const listed = data["components"];
  for (const c of !present(listed) ? [] : Array.isArray(listed) ? listed : [listed]) {
    if (!(typeof c === "string" && reg.components.has(c))) {
      add2("component-unknown", "block", `components names "${String(c)}", which isn't listed in docs/_meta/components.md; use ${[...reg.components].join(", ") || "a listed component"}`, at("components"));
    }
  }
  const tags = data["tags"];
  const tagList = !present(tags) ? [] : Array.isArray(tags) ? tags : [tags];
  for (const t of tagList) {
    const tag = typeof t === "string" ? t.replace(/^#/, "") : String(t);
    if (!reg.tags.has(tag)) add2("tag-unregistered", "block", `tag "${tag}" isn't in docs/_meta/tags.md; register it there first`, at("tags"));
  }
  for (const key of cls.required) {
    if (!present(data[key])) add2("property-missing", "block", `${cls.name} notes need ${key}`, at("class"));
  }
  if (under2(n.rel, "superpowers/archive")) {
    const parts = n.rel.split("/");
    const folder = parts.length > 3 ? parts[2] : void 0;
    const build = data["build"];
    if (folder === void 0) {
      add2("archive-build-folder", "block", "archived superpowers notes sit in a folder named for their build: superpowers/archive/<build>/", at("class"));
    } else if (typeof build === "string" && build !== folder) {
      add2("archive-build-folder", "block", `this note is filed under superpowers/archive/${folder}/ but names build "${build}"; move it to superpowers/archive/${build}/ or fix build:`, at("build"));
    }
  }
  const tier = data["tier"];
  if (present(tier) && tier !== "always" && tier !== "scoped") add2("tier-invalid", "block", `tier is always or scoped, not "${String(tier)}"`, at("tier"));
  if (tier === "scoped") {
    const paths = data["paths"];
    if (!Array.isArray(paths) || paths.length === 0 || paths.some((p) => typeof p !== "string" || p === "")) {
      add2("scoped-paths-missing", "block", 'a scoped rule needs paths: a list of the paths it applies to, e.g. paths: ["data/pipelines/**"]', at("tier"));
    }
  }
  const known = /* @__PURE__ */ new Set([...UNIVERSAL, ...cls.required, ...cls.optional]);
  for (const key of Object.keys(data)) {
    if (!known.has(key)) add2("property-unknown", "warn", `property "${key}" isn't part of the ${cls.name} class; add it to the class's optional list or remove it`, at(key));
  }
  const judge = (inner, line3) => {
    const state = linkState(docs, inner);
    if (state === "short") add2("link-short", "warn", `[[${inner}]] isn't a full vault path; links use the path from docs/, e.g. [[dev/systems/name]]`, line3);
    if (state === "unresolved") add2("link-unresolved", "warn", `[[${inner}]] doesn't resolve to a file in docs/`, line3);
  };
  for (const key of TYPED_LINKS) {
    const { links, malformed } = typedLinkValues(data[key]);
    if (malformed > 0) add2("link-malformed", "warn", `${key} holds values that aren't quoted wikilinks; write them as "[[path/from/docs]]"`, at(key));
    for (const inner of links) judge(inner, at(key));
  }
  const scan = scanBody(n.fm.body, n.fm.bodyLine);
  for (const line3 of scan.jsBlocks) add2("js-query", "block", "JavaScript query blocks (dataviewjs, datacorejs) are not allowed in repo notes", line3);
  for (const link2 of scan.links) judge(link2.target, link2.line);
  for (const line3 of scan.inlineFields) add2("inline-field", "warn", "Dataview inline fields (key:: value) are not part of the property contract; use frontmatter", line3);
  return out;
}

// core/vault/stale.ts
import { existsSync as existsSync13 } from "node:fs";
import { join as join12 } from "node:path";
var gitCommitTime = (root, path) => {
  const r = gitTry(root, ["log", "-1", "--format=%ct", "--", path]);
  return r.ok && r.out ? Number(r.out) : null;
};
function staleFindings(root, notes, reg, time2 = gitCommitTime) {
  if (!insideGit(root)) return { findings: [], notice: "--stale needs a git repository; no stale checks ran" };
  const out = [];
  for (const n of notes) {
    const source = n.fm.data?.["source"];
    if (!noteClass(n, reg)?.thing || typeof source !== "string" || !existsSync13(join12(root, source))) continue;
    const code = time2(root, source);
    const written2 = time2(root, n.file);
    if (code !== null && written2 !== null && code > written2) {
      out.push(finding("stale-source", "warn", n.file, `${source} changed after this note was last committed; check the note still matches`, n.fm.keyLines.get("source")));
    }
  }
  return { findings: out, notice: null };
}

// core/vault/check.ts
var toPosix = (p) => p.replace(/\\/g, "/");
function collect(dir, rel, notes, findings) {
  for (const e of readdirSync10(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) collect(join13(dir, e.name), r, notes, findings);
    else if (e.isFile() && e.name.endsWith(".md")) {
      if (r.split("/").includes("assets")) findings.push(finding("assets-note", "block", `docs/${r}`, "assets/ folders hold files, not notes; move the note to its class folder"));
      else notes.push(r);
    }
  }
}
function walkVault(docs) {
  const notes = [];
  const findings = [];
  for (const e of readdirSync10(docs, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === META) continue;
    if (e.isDirectory()) {
      if (!DIVISIONS.includes(e.name)) {
        findings.push(finding("top-level", "block", `docs/${e.name}/`, `docs/ holds only the six divisions (${DIVISIONS.join(", ")}) and _meta/`));
      } else if (e.name === "superpowers") {
        const archive = readdirSync10(join13(docs, "superpowers"), { withFileTypes: true }).find((d) => d.name === "archive" && d.isDirectory());
        if (archive) collect(join13(docs, "superpowers", "archive"), "superpowers/archive", notes, findings);
      } else {
        collect(join13(docs, e.name), e.name, notes, findings);
      }
    } else if (e.isFile() && e.name.endsWith(".md") && e.name !== "README.md") {
      findings.push(finding("top-level", "block", `docs/${e.name}`, "notes live inside a division, not at the top of docs/"));
    }
  }
  return { notes: notes.sort(), findings };
}
function vaultRules(notes, reg) {
  const out = [];
  const bySource = /* @__PURE__ */ new Map();
  for (const n of notes) {
    const cls = noteClass(n, reg);
    const source = n.fm.data?.["source"];
    if (cls?.thing && typeof source === "string" && source.trim() !== "") {
      const key = `${cls.name}\0${source.trim()}`;
      bySource.set(key, [...bySource.get(key) ?? [], n]);
    }
  }
  for (const group of bySource.values()) {
    if (group.length < 2) continue;
    for (const n of group) {
      const others = group.filter((g) => g !== n).map((g) => g.file).join(", ");
      out.push(finding("source-duplicate", "block", n.file, `source "${String(n.fm.data?.["source"])}" is also described by ${others}; keep one note per source`, n.fm.keyLines.get("source")));
    }
  }
  const superseded = /* @__PURE__ */ new Set();
  for (const n of notes) for (const inner of typedLinkValues(n.fm.data?.["supersedes"]).links) for (const f of linkFiles(inner)) superseded.add(f);
  for (const n of notes) {
    if (n.fm.data?.["status"] === "superseded" && !superseded.has(n.rel)) {
      out.push(finding("supersede-orphan", "warn", n.file, "this note is superseded, but no note says supersedes: pointing to it", n.fm.keyLines.get("status")));
    }
  }
  return out;
}
var order = (a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0) || a.rule.localeCompare(b.rule);
function checkVault(root, opts = {}) {
  const docs = join13(root, "docs");
  if (!isVault(docs)) return { vault: false, notes: 0, findings: [], notices: ["not a nexus vault: docs/_meta/classes/ not found"] };
  const { registry, findings } = readRegistry(docs);
  const notices = [];
  const supported = opts.supported ?? CONTRACT_VERSION;
  if (registry.contract !== null && registry.contract > supported) {
    const newer = finding("contract-newer", "block", `docs/${META}/contract.md`, `this vault follows contract ${registry.contract}; this nexus supports ${supported}. Update nexus.`);
    return { vault: true, notes: 0, findings: [...findings, newer].sort(order), notices };
  }
  if (registry.contract !== null && registry.contract < supported) {
    findings.push(finding("contract-older", "warn", `docs/${META}/contract.md`, `this vault follows contract ${registry.contract}; this nexus supports ${supported}. The vault can be upgraded.`));
  }
  const walk = walkVault(docs);
  findings.push(...walk.findings);
  const texts = /* @__PURE__ */ new Map();
  const notes = walk.notes.map((rel) => {
    const text = readFileSync8(join13(docs, rel), "utf8");
    texts.set(rel, text);
    return { rel, file: `docs/${rel}`, fm: readFrontmatter(text) };
  });
  for (const n of notes) findings.push(...checkNote(n, registry, docs));
  findings.push(...vaultRules(notes, registry));
  for (const n of notes) {
    const m = readMarker(texts.get(n.rel) ?? "");
    if (m && m.hash !== m.actual) {
      findings.push(finding("generated-modified", "block", n.file, `this file is generated and was changed after nexus wrote it: run \`nexus docs generate\`; to change what it says, edit its source (${m.source}) first`, m.line));
    }
  }
  if (opts.stale) {
    const stale = staleFindings(root, notes, registry);
    findings.push(...stale.findings);
    if (stale.notice) notices.push(stale.notice);
  }
  let result = findings;
  if (opts.file !== void 0) {
    const target = toPosix(relative4(root, resolve5(root, opts.file)));
    result = findings.filter((f) => f.file === target || f.rule === "registry-invalid" || f.rule === "class-file-name" || f.rule.startsWith("contract-"));
  }
  return { vault: true, notes: notes.length, findings: result.sort(order), notices };
}

// core/vault/generate.ts
import { existsSync as existsSync14, mkdirSync as mkdirSync4, readdirSync as readdirSync11, readFileSync as readFileSync9, rmSync as rmSync2, writeFileSync as writeFileSync4 } from "node:fs";
import { dirname as dirname5, join as join14 } from "node:path";

// core/init/shared.ts
var BLOCK_START = "<!-- nexus:start -->";
var BLOCK_END = "<!-- nexus:end -->";
var RULES_START = "<!-- nexus:rules:start -->";
var RULES_END = "<!-- nexus:rules:end -->";
var withoutSection = (text) => text.replace(/<!-- nexus:rules:start -->[\s\S]*?<!-- nexus:rules:end -->/, `${RULES_START}
${RULES_END}`);
var eolOf = (text) => text.includes("\r\n") ? "\r\n" : "\n";
var withEnd = (text, eol) => text === "" || text.endsWith("\n") ? text : `${text}${eol}`;
function addLines(current, lines2) {
  if (current === null) return { status: "create", text: `${lines2.join("\n")}
` };
  const eol = eolOf(current);
  const have = new Set(current.split(/\r?\n/).map((l) => l.trim()));
  const missing = lines2.filter((l) => !have.has(l));
  if (!missing.length) return { status: "present" };
  return { status: "add", text: `${withEnd(current, eol)}${missing.join(eol)}${eol}` };
}
var MARKETPLACE_SOURCE = '{ "source": { "source": "github", "repo": "northology/nexus" } }';
function addSettings(current) {
  if (current === null) {
    return { status: "create", text: `{
  "extraKnownMarketplaces": {
    "nexus": ${MARKETPLACE_SOURCE}
  },
  "enabledPlugins": {
    "nexus@nexus": true
  }
}
` };
  }
  const bom = current.startsWith("\uFEFF") ? "\uFEFF" : "";
  const raw2 = current.slice(bom.length);
  let data;
  try {
    data = JSON.parse(raw2);
  } catch {
    return { status: "conflict", reason: `isn't valid JSON (comments aren't allowed), so init won't rewrite it; add "extraKnownMarketplaces": { "nexus": ${MARKETPLACE_SOURCE} } and "enabledPlugins": { "nexus@nexus": true } by hand` };
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { status: "conflict", reason: "isn't a JSON object" };
  const settings = data;
  const enabled = settings["enabledPlugins"] ?? {};
  if (typeof enabled !== "object" || enabled === null || Array.isArray(enabled)) return { status: "conflict", reason: "enabledPlugins isn't an object" };
  const markets = settings["extraKnownMarketplaces"] ?? {};
  if (typeof markets !== "object" || markets === null || Array.isArray(markets)) return { status: "conflict", reason: "extraKnownMarketplaces isn't an object" };
  const plugins = enabled;
  if (plugins["nexus@nexus"] !== void 0 && plugins["nexus@nexus"] !== true) {
    return { status: "conflict", reason: `enabledPlugins["nexus@nexus"] is set to ${JSON.stringify(plugins["nexus@nexus"])}; init won't change it` };
  }
  const needPlugin = plugins["nexus@nexus"] === void 0;
  const needMarket = markets["nexus"] === void 0;
  if (!needPlugin && !needMarket) return { status: "present" };
  let text = raw2;
  if (needPlugin) {
    const at = openings(text, "enabledPlugins");
    text = at.key === -1 ? insertMember(text, at.root, '"enabledPlugins": { "nexus@nexus": true }') : insertMember(text, at.key, '"nexus@nexus": true');
  }
  if (needMarket) {
    const at = openings(text, "extraKnownMarketplaces");
    text = at.key === -1 ? insertMember(text, at.root, `"extraKnownMarketplaces": { "nexus": ${MARKETPLACE_SOURCE} }`) : insertMember(text, at.key, `"nexus": ${MARKETPLACE_SOURCE}`);
  }
  return { status: "add", text: `${bom}${text}` };
}
function openings(raw2, name) {
  let depth = 0;
  let root = -1;
  let enabled = -1;
  let start = -1;
  let inString = false;
  let escaped = false;
  let lastString = "";
  let key = "";
  for (let i = 0; i < raw2.length; i += 1) {
    const c = raw2[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') {
        inString = false;
        lastString = JSON.parse(raw2.slice(start, i + 1));
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      start = i;
    } else if (c === ":" && depth === 1) key = lastString;
    else if (c === "," && depth === 1) key = "";
    else if (c === "{" || c === "[") {
      depth += 1;
      if (depth === 1) root = i + 1;
      else if (depth === 2 && c === "{" && key === name) enabled = i + 1;
    } else if (c === "}" || c === "]") depth -= 1;
  }
  return { root, key: enabled };
}
function insertMember(raw2, at, member) {
  const after = raw2.slice(at);
  const gap = /^\s*/.exec(after)?.[0] ?? "";
  if (after.slice(gap.length).startsWith("}")) return `${raw2.slice(0, at)} ${member} ${after.slice(gap.length)}`;
  if (gap.includes("\n")) {
    const eol = eolOf(raw2);
    const indent = gap.slice(gap.lastIndexOf("\n") + 1);
    return `${raw2.slice(0, at)}${eol}${indent}${member},${after}`;
  }
  return `${raw2.slice(0, at)} ${member},${after}`;
}
function addBlock(current, block) {
  if (current === null) return { status: "create", text: block };
  const eol = eolOf(current);
  const start = current.indexOf(BLOCK_START);
  if (start === -1) {
    const body = withEnd(current, eol);
    const gap = body === "" || body.endsWith(`${eol}${eol}`) ? "" : eol;
    return { status: "add", text: `${body}${gap}${block.replace(/\r?\n/g, eol)}` };
  }
  const end = current.indexOf(BLOCK_END, start);
  if (end === -1) return { status: "conflict", reason: `has ${BLOCK_START} with no ${BLOCK_END}` };
  const existing = withoutSection(current.slice(start, end + BLOCK_END.length).replace(/\r\n/g, "\n"));
  const wanted = withoutSection(block.replace(/\r\n/g, "\n").trimEnd());
  return existing === wanted ? { status: "present" } : { status: "conflict", reason: "already has a nexus block with other content; init leaves it alone" };
}

// core/vault/generate.ts
var RULES_DIR = ".claude/rules/nexus";
var HUBS_DIR = "docs/dev/context";
var AGENT_RULES_DIR = ".agents/rules";
var AGENT_RULES_PREFIX = "nexus-";
var AGENTS_FILE = "AGENTS.md";
var SECTION_SOURCE = "docs/governance/rules/";
var MARKERS = [BLOCK_START, BLOCK_END, RULES_START, RULES_END];
function isGeneratedRule(harness, path) {
  const target = ruleTarget(harness);
  if (target === null) return false;
  if (!path.startsWith(`${target.dir}/`)) return false;
  const rest = path.slice(target.dir.length + 1);
  return target.prefix === "" || rest.startsWith(target.prefix) && rest.endsWith(".md") && !rest.includes("/");
}
function ruleTarget(harness) {
  if (harness === "claude-code") return { dir: RULES_DIR, prefix: "" };
  if (harness === "antigravity") return { dir: AGENT_RULES_DIR, prefix: AGENT_RULES_PREFIX };
  return null;
}
var CODEX_DOC_MAX_BYTES = 32768;
var AGY_RULE_MAX_BYTES = 24e3;
function agyCapWarnings(expected) {
  const n = (v) => v.toLocaleString("en-US");
  const out = [];
  for (const [file, text] of [...expected].sort(([a], [b]) => a.localeCompare(b))) {
    if (!file.startsWith(`${AGENT_RULES_DIR}/${AGENT_RULES_PREFIX}`)) continue;
    const bytes = Buffer.byteLength(text, "utf8");
    if (bytes > AGY_RULE_MAX_BYTES) {
      out.push(`${file} is ${n(bytes)} bytes, over the ${n(AGY_RULE_MAX_BYTES)} bytes Antigravity reads per rule file: Antigravity truncates what comes after.`);
    }
  }
  return out;
}
function capWarning(text, rules) {
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes <= CODEX_DOC_MAX_BYTES) return null;
  const n = (v) => v.toLocaleString("en-US");
  const largest = [...rules].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((r) => `${r.source} (${n(r.bytes)} bytes)`);
  return `AGENTS.md would be ${n(bytes)} bytes, over the ${n(CODEX_DOC_MAX_BYTES)} bytes Codex reads (project_doc_max_bytes): Codex won't see what comes after.${largest.length ? ` Largest nexus rules: ${largest.join(", ")}.` : ""}`;
}
var archived = (rel) => rel.startsWith("governance/archive/") || rel.startsWith("superpowers/archive/");
var link = (rel) => `- [[${rel.replace(/\.md$/, "")}]]`;
function trimBlank(lines2) {
  let a = 0;
  let b = lines2.length;
  while (a < b && (lines2[a] ?? "").trim() === "") a += 1;
  while (b > a && (lines2[b - 1] ?? "").trim() === "") b -= 1;
  return lines2.slice(a, b);
}
function ruleHead(harness, paths) {
  if (harness === "antigravity") {
    return ["---", ...paths.length ? ["trigger: glob", `globs: ${JSON.stringify(paths.join(", "))}`] : ["trigger: always_on"], "---"];
  }
  return paths.length ? ["---", "paths:", ...paths.map((p) => `  - ${JSON.stringify(p)}`), "---"] : [];
}
function ruleFiles2(docs, g, harness) {
  const target = ruleTarget(harness);
  const sources = /* @__PURE__ */ new Map();
  for (const n of docs) {
    const d = n.fm.data;
    if (!d || d["class"] !== "rule" || d["status"] !== "active" || archived(n.rel)) continue;
    const source = `docs/${n.rel}`;
    const name = (n.rel.split("/").at(-1) ?? "").replace(/\.md$/, "");
    const file = target === null ? source : `${target.dir}/${target.prefix}${name}.md`;
    const paths = Array.isArray(d["paths"]) ? d["paths"].filter((p) => typeof p === "string" && p !== "") : [];
    if (d["tier"] === "scoped" && paths.length === 0) {
      g.issues.push({ file: source, kind: "invalid" });
      g.refusals.push(`${source} is a scoped rule with no paths, so it would load everywhere; give it paths: (nexus docs check names the problem)`);
      continue;
    }
    const earlier = sources.get(file);
    if (earlier) {
      g.out.delete(file);
      g.issues.push({ file, kind: "duplicate" });
      g.refusals.push(`${earlier} and ${source} both generate ${file}; rename one of the rule notes`);
      continue;
    }
    sources.set(file, source);
    const scoped = d["tier"] === "scoped" ? paths : [];
    const quoted = target === null ? MARKERS.find((m) => n.fm.body.some((l) => l.includes(m))) : void 0;
    if (quoted !== void 0) {
      g.issues.push({ file: source, kind: "invalid" });
      g.refusals.push(`${source} quotes a nexus block marker (${quoted}); inside AGENTS.md it would cut nexus's section short, so reword it`);
      continue;
    }
    if (target === null) g.rules.push({ source, body: trimBlank(n.fm.body), paths: scoped });
    else g.out.set(file, withMarker([...ruleHead(harness, scoped), ...trimBlank(n.fm.body), ""].join("\n"), source));
  }
}
function demote(lines2) {
  let fence = null;
  return lines2.map((line3) => {
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(line3)?.[1];
    if (f !== void 0 && (fence === null || f[0] === fence[0] && f.length >= fence.length)) fence = fence === null ? f : null;
    const h = fence === null ? /^(#{1,6})([ \t].*)$/.exec(line3) : null;
    return h?.[1] && h[2] !== void 0 ? `${"#".repeat(Math.min(6, h[1].length + 3))}${h[2]}` : line3;
  });
}
function codexSection(rules) {
  const sorted = [...rules].sort((a, b) => a.source.localeCompare(b.source));
  const always = sorted.filter((r) => r.paths.length === 0);
  const scoped = sorted.filter((r) => r.paths.length > 0);
  const lines2 = ["### Standing rules", ""];
  if (!sorted.length) lines2.push("The vault has no active rules.");
  for (const r of always) lines2.push(...demote(r.body), "", `Generated from \`${r.source}\`.`, "");
  if (scoped.length) {
    lines2.push("Read each of these before working in its paths:", "");
    for (const r of scoped) {
      const title = r.body.map((l) => /^#{1,6}[ \t]+(.+?)[ \t#]*$/.exec(l)?.[1]).find((t) => t !== void 0);
      lines2.push(`- ${title ? `${title}: ` : ""}\`${r.source}\`, for ${r.paths.map((p) => `\`${p}\``).join(", ")}`);
    }
  }
  return withMarker([...trimBlank(lines2), ""].join("\n"), SECTION_SOURCE);
}
function findSection(text) {
  const block = text.indexOf(BLOCK_START);
  const blockEnd = block === -1 ? -1 : text.indexOf(BLOCK_END, block);
  const at = block === -1 ? -1 : text.indexOf(RULES_START, block);
  const end = at === -1 ? -1 : text.indexOf(RULES_END, at);
  if (blockEnd === -1 || at === -1 || end === -1 || end > blockEnd) return null;
  const nl = /^\r?\n/.exec(text.slice(at + RULES_START.length))?.[0] ?? "";
  return { start: at + RULES_START.length + nl.length, end };
}
function planSection(root, plan, section) {
  const path = join14(root, AGENTS_FILE);
  const current = existsSync14(path) ? readFileSync9(path, "utf8") : null;
  if (current !== null && MARKERS.some((m) => current.split(m).length > 2)) {
    plan.issues.push({ file: AGENTS_FILE, kind: "invalid" });
    plan.refusals.push(`${AGENTS_FILE}'s nexus rules section holds a nexus marker more than once, so its edges are unclear: put the block back to one ${BLOCK_START} \u2026 ${BLOCK_END} with one ${RULES_START} and ${RULES_END} inside, by hand`);
    return;
  }
  const at = current === null ? null : findSection(current);
  if (current === null || at === null) {
    plan.issues.push({ file: AGENTS_FILE, kind: "missing" });
    plan.refusals.push(`${AGENTS_FILE} has no nexus rules section (${RULES_START} and ${RULES_END} inside its nexus block): run nexus init from Codex, which adds nexus's block with that section, or put those two lines inside the block by hand`);
    return;
  }
  const inner = current.slice(at.start, at.end);
  if (lf(inner).trim() === "") {
    plan.writes.push(AGENTS_FILE);
    plan.issues.push({ file: AGENTS_FILE, kind: "missing" });
    return;
  }
  const marker = readMarker(inner);
  if (!marker) {
    plan.issues.push({ file: AGENTS_FILE, kind: "unmarked" });
    return;
  }
  if (lf(inner) === lf(section)) return;
  plan.writes.push(AGENTS_FILE);
  plan.issues.push({ file: AGENTS_FILE, kind: marker.hash === marker.actual ? "stale" : "edited" });
}
function agentsMdCap(root, section, rules) {
  const path = join14(root, AGENTS_FILE);
  const current = existsSync14(path) ? readFileSync9(path, "utf8") : null;
  const at = current === null ? null : findSection(current);
  if (current === null || at === null) return null;
  const always = rules.filter((r) => r.paths.length === 0).map((r) => ({ source: r.source, bytes: Buffer.byteLength(demote(r.body).join("\n"), "utf8") }));
  return capWarning(`${current.slice(0, at.start)}${section}${current.slice(at.end)}`, always);
}
var REPO_LOGS = ["governance/decisions.json", "governance/issues.json"];
function hubFiles(docs, components, out, docsDir) {
  const isRecord = (n) => n.fm.data?.["class"] === "build-record";
  const records = docs.filter((n) => !archived(n.rel) && isRecord(n));
  const logs = REPO_LOGS.filter((l) => existsSync14(join14(docsDir, l)));
  const live = docs.filter((n) => !archived(n.rel) && typeof n.fm.data?.["class"] === "string" && n.fm.data["class"] !== "hub");
  const componentOf = new Map(live.map((n) => [n.rel, n.fm.data?.["component"]]));
  const groups = components.length ? components.map((c) => ({ name: c, component: c, notes: live.filter((n) => n.fm.data?.["component"] === c) })) : DIVISIONS.map((d) => ({ name: d, component: "shared", notes: live.filter((n) => n.rel.startsWith(`${d}/`)) }));
  for (const g of groups) {
    const builds = components.length ? records.filter((r) => {
      const c = r.fm.data?.["components"];
      return (Array.isArray(c) ? c : [c]).includes(g.component);
    }) : g.name === "governance" ? records : [];
    const notes = g.notes.filter((n) => !isRecord(n));
    if (notes.length === 0 && builds.length === 0) continue;
    const byClass = /* @__PURE__ */ new Map();
    for (const n of notes) {
      const c = String(n.fm.data?.["class"]);
      byClass.set(c, [...byClass.get(c) ?? [], n.rel]);
    }
    const across = (key) => {
      if (!components.length) return [];
      const targets = notes.flatMap(
        (n) => typedLinkValues(n.fm.data?.[key]).links.flatMap((inner) => {
          const file = linkFiles(inner).find((f) => componentOf.has(f));
          return file && componentOf.get(file) !== g.component ? [file] : [];
        })
      );
      return [...new Set(targets)].sort();
    };
    const lines2 = ["---", "class: hub", `component: ${g.component}`, "---", `# ${g.name}`];
    for (const c of [...byClass.keys()].sort()) lines2.push("", `## ${c}`, "", ...(byClass.get(c) ?? []).sort().map(link));
    for (const [title, list2] of [["Uses", across("uses")], ["Feeds", across("feeds")]]) {
      if (list2.length) lines2.push("", `## ${title}`, "", ...list2.map(link));
    }
    if (builds.length) lines2.push("", "## Builds", "", ...builds.map((r) => r.rel).sort().map(link), ...logs.map((l) => `- [[${l}]]`));
    out.set(`${HUBS_DIR}/${g.name}.md`, withMarker([...lines2, ""].join("\n"), "the vault"));
  }
}
function outputs(root, harness) {
  const g = { out: /* @__PURE__ */ new Map(), issues: [], refusals: [], rules: [] };
  const docsDir = join14(root, "docs");
  if (!isVault(docsDir)) return g;
  const { registry } = readRegistry(docsDir);
  const docs = walkVault(docsDir).notes.map((rel) => ({ rel, fm: readFrontmatter(readFileSync9(join14(docsDir, rel), "utf8")) }));
  ruleFiles2(docs, g, harness);
  hubFiles(docs, [...registry.components].sort(), g.out, docsDir);
  return g;
}
function planGenerate(root, harness = currentHarness()) {
  const g = outputs(root, harness);
  const vault = isVault(join14(root, "docs"));
  const section = vault && harness === "codex" ? codexSection(g.rules) : null;
  const plan = { expected: g.out, writes: [], removes: [], issues: [...g.issues], refusals: [...g.refusals], section, warnings: [] };
  if (!vault) return plan;
  for (const [file, text] of [...plan.expected].sort(([a], [b]) => a.localeCompare(b))) {
    const path = join14(root, file);
    if (!existsSync14(path)) {
      plan.writes.push(file);
      plan.issues.push({ file, kind: "missing" });
      continue;
    }
    const current = readFileSync9(path, "utf8");
    const marker = readMarker(current);
    if (!marker) {
      plan.issues.push({ file, kind: "unmarked" });
      continue;
    }
    if (lf(current) === lf(text)) continue;
    plan.writes.push(file);
    plan.issues.push({ file, kind: marker.hash === marker.actual ? "stale" : "edited" });
  }
  if (section !== null) {
    planSection(root, plan, section);
    const warning = agentsMdCap(root, section, g.rules);
    if (warning) plan.warnings.push(warning);
  }
  if (harness === "antigravity") plan.warnings.push(...agyCapWarnings(plan.expected));
  const target = ruleTarget(harness);
  for (const { dir, prefix } of [...target ? [target] : [], { dir: HUBS_DIR, prefix: "" }]) {
    const abs = join14(root, dir);
    if (!existsSync14(abs)) continue;
    for (const e of readdirSync11(abs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = `${dir}/${e.name}`;
      if (!e.isFile() || !e.name.endsWith(".md") || !e.name.startsWith(prefix) || plan.expected.has(file) || plan.issues.some((i) => i.file === file && i.kind === "duplicate")) continue;
      if (readMarker(readFileSync9(join14(abs, e.name), "utf8"))) {
        plan.removes.push(file);
        plan.issues.push({ file, kind: "orphaned" });
      } else {
        plan.issues.push({ file, kind: "unmarked" });
      }
    }
  }
  return plan;
}
function applyGenerate(root, plan) {
  const unmarked = plan.issues.filter((i) => i.kind === "unmarked").map((i) => i.file);
  const reasons = [...plan.refusals];
  if (unmarked.length) {
    reasons.push(`${unmarked.join(", ")} ${unmarked.length === 1 ? "has" : "have"} no generated marker. nexus never overwrites or deletes a file it can't prove it wrote: move it out of the way, then run nexus docs generate again.`);
  }
  if (reasons.length) throw new NexusError(reasons.join("\n"));
  for (const file of plan.writes) {
    const path = join14(root, file);
    if (file === AGENTS_FILE && plan.section !== null) {
      const current = readFileSync9(path, "utf8");
      const at = findSection(current);
      if (at === null) throw new NexusError(`${AGENTS_FILE} lost its nexus rules section while generate ran; run it again`);
      const eol = current.includes("\r\n") ? "\r\n" : "\n";
      writeFileSync4(path, `${current.slice(0, at.start)}${plan.section.replace(/\n/g, eol)}${current.slice(at.end)}`);
      continue;
    }
    mkdirSync4(dirname5(path), { recursive: true });
    writeFileSync4(path, plan.expected.get(file) ?? "");
  }
  for (const file of plan.removes) rmSync2(join14(root, file), { force: true });
}

// core/vault/upgrade.ts
import { existsSync as existsSync16, mkdirSync as mkdirSync5, readdirSync as readdirSync13, readFileSync as readFileSync11, rmSync as rmSync3, writeFileSync as writeFileSync5 } from "node:fs";
import { dirname as dirname6, join as join16, relative as relative5, sep as sep4 } from "node:path";

// core/lifecycle.ts
import { existsSync as existsSync15, readdirSync as readdirSync12, readFileSync as readFileSync10 } from "node:fs";
import { join as join15 } from "node:path";
var ANSWERS_FILE = ".answers.json";
var ANSWERS_ENDING = "\\.answers\\.json";
function finishGateName(build) {
  return `finish-${currentPhase(build)}`;
}
function approvedFinishGate(root, name, gate) {
  try {
    const request = readGate(root, name, gate);
    const file = gatePath(root, name, gate, true);
    if (request.type !== "approve" || !existsSync15(file)) return false;
    const data = readJson(file);
    if (validate("gate-answers", data).length) return false;
    const answers = data;
    return answers.decision === "approve" && checkAnswers(request, answers).length === 0;
  } catch {
    return false;
  }
}
function finishApproved(root, name) {
  try {
    const pattern = finishGatePattern(currentPhase(readBuild(root, name)), ANSWERS_ENDING);
    return readdirSync12(buildPath(root, name, "gates")).filter((file) => pattern.test(file)).some((file) => approvedFinishGate(root, name, file.slice(0, -ANSWERS_FILE.length)));
  } catch {
    return false;
  }
}
function changeStage(root, name, stage, now) {
  const build = readBuild(root, name);
  if (build.stage === "close-out" && stage !== "close-out") {
    throw new NexusError(`Phase "${currentPhase(build)}" is closed. Start the next phase with \`nexus phase start <name>\`.`, 409);
  }
  if (stage !== "close-out") return setStage(root, name, stage);
  if (!finishApproved(root, name)) {
    const gate = finishGateName(build);
    throw new NexusError(`A phase moves to close-out only after the user approves the "${gate}" gate in the cockpit. Open that approve gate first. A sent-back finish gate is reopened as "${gate}-2" (then -3, \u2026).`, 409);
  }
  const phases = phasesOf(build);
  const last = phases.at(-1);
  if (last && last.finished === null) last.finished = now;
  const next = { ...build, stage: "close-out", phase: currentPhase(build), phases };
  writeBuild(root, next);
  return next;
}
function readRaw(file) {
  const data = JSON.parse(readFileSync10(file, "utf8"));
  return typeof data === "object" && data !== null && !Array.isArray(data) ? data : null;
}
function activeBuilds(root) {
  return listBuilds(root).filter((name) => {
    try {
      const build = readRaw(join15(root, BUILD_DIR, name, "build.json"));
      if (build?.["stage"] !== "close-out") return true;
      const phase = build["phase"] ?? name;
      if (!isReadableName(phase)) return true;
      const gates = join15(root, BUILD_DIR, name, "gates");
      const pattern = finishGatePattern(phase, ANSWERS_ENDING);
      return !readdirSync12(gates).some((file) => {
        if (!pattern.test(file)) return false;
        const answers = readRaw(join15(gates, file));
        return answers?.["gate"] === file.slice(0, -ANSWERS_FILE.length) && answers["decision"] === "approve";
      });
    } catch {
      return true;
    }
  });
}

// core/vault/upgrade.ts
var nothing = (problem) => ({ adds: [], contract: null, problems: [problem] });
var CONTRACT_LINE = `docs/${META}/contract.md has no contract: line to raise; fix it before upgrading`;
function raiseContract(text, to) {
  const block = /^﻿?---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/.exec(text)?.[0];
  if (block === void 0) return null;
  const line3 = /^(contract:[ \t]*)\d+(?:\.0+)?(?=[ \t]*(?:#.*)?\r?$)/m;
  if (!line3.test(block)) return null;
  return block.replace(line3, `$1${to}`) + text.slice(block.length);
}
function planUpgrade(root, standard) {
  const docs = join16(root, "docs");
  if (!isVault(docs)) return nothing("docs/_meta/classes/ not found: run nexus init first");
  const { registry } = readRegistry(docs);
  const contractFile = join16(docs, META, "contract.md");
  const hasContract = existsSync16(contractFile);
  if (hasContract && registry.contract === null) return nothing(`docs/${META}/contract.md can't be read; fix it before upgrading`);
  const from = hasContract ? registry.contract : null;
  if (from !== null && from > CONTRACT_VERSION) return nothing(`this vault follows contract ${from}; this nexus supports ${CONTRACT_VERSION}. Update nexus.`);
  if (from !== null && from !== CONTRACT_VERSION && raiseContract(readFileSync11(contractFile, "utf8"), CONTRACT_VERSION) === null) return nothing(CONTRACT_LINE);
  const adds = [];
  const classes = join16(standard, "classes");
  for (const file of readdirSync13(classes).filter((f) => f.endsWith(".md")).sort()) {
    const name = file.slice(0, -3);
    if (registry.classes.has(name) || existsSync16(join16(docs, META, "classes", file))) continue;
    adds.push({ path: `docs/${META}/classes/${file}`, data: readFileSync11(join16(classes, file), "utf8") });
  }
  if (!hasContract) adds.push({ path: `docs/${META}/contract.md`, data: readFileSync11(join16(standard, "contract.md"), "utf8") });
  return { adds, contract: from === CONTRACT_VERSION ? null : { from, to: CONTRACT_VERSION }, problems: [] };
}
function applyUpgrade(root, plan) {
  if (plan.problems.length) throw new NexusError(plan.problems.join("; "));
  const appeared = (path) => new NexusError(`${path} appeared since the plan was made; nothing was changed`);
  for (const a of plan.adds) if (existsSync16(join16(root, a.path))) throw appeared(a.path);
  const contractFile = join16(root, "docs", META, "contract.md");
  let raised = null;
  if (plan.contract && plan.contract.from !== null) {
    raised = raiseContract(readFileSync11(contractFile, "utf8"), plan.contract.to);
    if (raised === null) throw new NexusError(CONTRACT_LINE);
  }
  const written2 = [];
  try {
    for (const a of plan.adds) {
      const file = join16(root, a.path);
      mkdirSync5(dirname6(file), { recursive: true });
      writeFileSync5(file, a.data, { flag: "wx" });
      written2.push(file);
    }
    if (raised !== null) writeFileSync5(contractFile, raised);
  } catch (e) {
    for (const f of written2) rmSync3(f, { force: true });
    const path = e.path;
    if (e.code === "EEXIST" && path !== void 0) throw appeared(relative5(root, path).split(sep4).join("/"));
    throw e;
  }
}
function upgradeRefusal(root) {
  const [active] = activeBuilds(root);
  return active === void 0 ? null : `build "${active}" is active: docs/${META}/ is walled during a build, so upgrade once it closes (decommission upgrades the vault for you)`;
}

// core/decommission/archive.ts
var import_yaml2 = __toESM(require_dist(), 1);
import { copyFileSync, existsSync as existsSync17, mkdirSync as mkdirSync6, readdirSync as readdirSync14, readFileSync as readFileSync12, writeFileSync as writeFileSync6 } from "node:fs";
import { dirname as dirname7, join as join17 } from "node:path";
var KINDS = [["specs", "spec"], ["plans", "plan"], ["reports", "report"], ["audits", "report"]];
function filesBelow(dir, rel = "") {
  if (!existsSync17(dir)) return [];
  return readdirSync14(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith(".")).sort((a, b) => a.name.localeCompare(b.name)).flatMap((e) => e.isDirectory() ? filesBelow(join17(dir, e.name), `${rel}${e.name}/`) : e.isFile() ? [`${rel}${e.name}`] : []);
}
function archivedNote(text, cls, build, from) {
  const fm = readFrontmatter(text);
  if (fm.error) throw new NexusError(`${from}: ${fm.error}`);
  const props = { component: "shared", ...fm.data ?? {}, class: cls, build };
  return `---
${(0, import_yaml2.stringify)(props)}---
${fm.body.join("\n")}`;
}
function archiveDocuments(root, build) {
  const from = /* @__PURE__ */ new Map();
  const jobs = [];
  for (const [folder, cls] of KINDS) {
    for (const rel of filesBelow(buildPath(root, build, "documents", folder))) {
      const source = `documents/${folder}/${rel}`;
      if (source === reportDraft(build)) continue;
      const other = from.get(rel.toLowerCase());
      if (other) throw new NexusError(`${other} and ${source} would both archive to ${archiveDir(build)}/${rel}: rename one`);
      from.set(rel.toLowerCase(), source);
      jobs.push({ source, rel, cls });
    }
  }
  return jobs.map(({ source, rel, cls }) => {
    const path = `${archiveDir(build)}/${rel}`;
    const abs = join17(root, path);
    const file = buildPath(root, build, ...source.split("/"));
    mkdirSync6(dirname7(abs), { recursive: true });
    if (rel.toLowerCase().endsWith(".md")) writeFileSync6(abs, archivedNote(readFileSync12(file, "utf8"), cls, build, source));
    else copyFileSync(file, abs);
    return path;
  });
}

// core/decommission/build-record.ts
var import_yaml3 = __toESM(require_dist(), 1);
import { existsSync as existsSync18, mkdirSync as mkdirSync7, readFileSync as readFileSync13, writeFileSync as writeFileSync7 } from "node:fs";
import { dirname as dirname8, join as join18 } from "node:path";
var list = (v) => v === void 0 || v === null ? null : Array.isArray(v) ? v : [v];
function draft(root, build) {
  const file = buildPath(root, build, ...reportDraft(build).split("/"));
  return existsSync18(file) ? readFrontmatter(readFileSync13(file, "utf8")) : null;
}
function approvals(root, build) {
  const gates = new Set(readSnapshot(root, build, { progress: false }).gates.filter((g) => g.request.type === "approve").map((g) => g.name));
  return readLog(root, build, "decisions").entries.filter((e) => gates.has(e.name));
}
function candidates(root, build) {
  const own4 = (source) => source.endsWith(" gate") && isDecommissionGate(source.slice(0, -" gate".length), build);
  const approved = new Set(approvals(root, build).map((e) => e.name));
  return readLog(root, build, "decisions").entries.filter((e) => e.status === "accepted" && !own4(e.source) && !approved.has(e.name));
}
function chosenDecisions(root, build) {
  const names = new Set((list(draft(root, build)?.data?.["decisions"]) ?? []).map(String));
  return candidates(root, build).filter((e) => names.has(e.name));
}
function recordProblems(root, build) {
  const fm = draft(root, build);
  if (!fm) return [];
  if (fm.error) return [`the final report's frontmatter can't be read: ${fm.error}`];
  const out = [];
  const data = fm.data ?? {};
  const known = candidates(root, build).map((e) => e.name);
  const listed = list(data["decisions"]);
  if (listed === null) {
    if (known.length) out.push(`list the build's decisions of note in the draft's frontmatter: decisions: [...], from ${known.join(", ")} (an empty list is a choice)`);
  } else {
    const strangers = listed.map(String).filter((n) => !known.includes(n));
    if (strangers.length) out.push(`decisions names ${strangers.join(", ")}, which aren't accepted decisions of the build (approvals stay with it): use ${known.join(", ") || "none"}`);
  }
  const docs = join18(root, "docs");
  const components = isVault(docs) ? [...readRegistry(docs).registry.components] : [];
  if (components.length) {
    const named = list(data["components"])?.map(String) ?? [];
    if (!named.length) out.push(`name the components the build touched in the draft's frontmatter: components: [${components.join(", ")}]`);
    const unlisted = named.filter((c) => !components.includes(c));
    if (unlisted.length) out.push(`components names ${unlisted.join(", ")}, which isn't listed in docs/_meta/components.md: use ${components.join(", ")}`);
  }
  return out;
}
var day = (time2) => (time2 ?? "").slice(0, 10);
var linkTo = (repoPath) => `- [[${repoPath.replace(/^docs\//, "").replace(/\.md$/, "")}]]`;
function writeBuildRecord(root, build, archived2, carried = []) {
  const fm = draft(root, build);
  if (!fm || fm.error) throw new NexusError(`the final report can't be read: ${fm?.error ?? "it is missing"}`);
  const { decisions: _chosen, ...own4 } = fm.data ?? {};
  const components = list(own4["components"]);
  const props = { ...own4, class: "build-record", component: "shared", build, ...components ? { components } : {}, "nex-category": "build-record" };
  const body = fm.body.join("\n").replace(/\s+$/, "");
  const approved = approvals(root, build).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.name.localeCompare(b.name)).map((e) => `${e.name} ${e.status === "accepted" ? "approved" : "sent back"} ${day(e.time)}`);
  const parts = [body];
  if (approved.length) parts.push("## Approvals", approved.join(" \xB7 "));
  if (archived2.length) parts.push("## Archive", archived2.map(linkTo).join("\n"));
  if (carried.length) parts.push("## Carried", carried.map(linkTo).join("\n"));
  const path = buildRecordPath(build);
  mkdirSync7(dirname8(join18(root, path)), { recursive: true });
  writeFileSync7(join18(root, path), `---
${(0, import_yaml3.stringify)(props)}---
${parts.join("\n\n")}
`);
  return path;
}

// core/decommission/carry.ts
var import_yaml4 = __toESM(require_dist(), 1);
import { copyFileSync as copyFileSync2, existsSync as existsSync19, mkdirSync as mkdirSync8, readdirSync as readdirSync15, readFileSync as readFileSync14, rmSync as rmSync4, statSync as statSync6, writeFileSync as writeFileSync8 } from "node:fs";
import { dirname as dirname9, join as join19 } from "node:path";
var CARRY_LIMIT = 5 * 1024 * 1024;
var SCRATCH = ".scratch";
var CARRIED = "_carried";
var readOr = (file) => {
  try {
    return readFileSync14(file, "utf8");
  } catch {
    return "";
  }
};
function buildWorkspaces(root, build) {
  const base = join19(root, ...LEDGER_DIR);
  if (!existsSync19(base)) return [];
  const prefix = `.build/${build}/`.toLowerCase();
  return readdirSync15(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((name) => {
    const marker = readOr(join19(base, name, "plan-path"));
    const plans = ledgerPlanPaths(readOr(join19(base, name, "progress.md")), marker || null, root);
    return plans.some((p) => p.startsWith(prefix));
  }).sort();
}
var OWN_FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
function carriedNote(text, dest, build) {
  const own4 = OWN_FRONTMATTER.exec(text);
  const rest = own4 ? text.slice(own4[0].length) : text;
  const blocked = scanBody(rest.split("\n"), 1).jsBlocks.length > 0 || dest.split("/").includes("assets") || readMarker(text) !== null;
  if (blocked) return { dest: `${dest}.txt`, text };
  const yaml = own4 ? `\`\`\`yaml
${own4[1] ?? ""}
\`\`\`
` : "";
  return { dest, text: `---
${(0, import_yaml4.stringify)({ class: "report", component: "shared", build })}---
${yaml}${rest}` };
}
function carryScratch(root, build) {
  const base = `${archiveDir(build)}/${CARRIED}`;
  const jobs = [];
  const notes = `.build/${build}/notes`;
  for (const rel of filesBelow(join19(root, notes))) jobs.push({ source: `${notes}/${rel}`, dest: `${base}/notes/${rel}`, kept: true });
  for (const rel of filesBelow(join19(root, SCRATCH))) jobs.push({ source: `${SCRATCH}/${rel}`, dest: `${base}/scratch/${rel}` });
  for (const ws of buildWorkspaces(root, build)) {
    const from = [...LEDGER_DIR, ws].join("/");
    for (const rel of filesBelow(join19(root, from))) jobs.push({ source: `${from}/${rel}`, dest: `${base}/superpowers/${ws}/${rel}` });
  }
  const skipped = [];
  const written2 = /* @__PURE__ */ new Map();
  const kept = new Set(jobs.filter((j) => j.kept).map((j) => j.source));
  for (const { source, dest } of jobs) {
    const file = join19(root, source);
    if (statSync6(file).size > CARRY_LIMIT) {
      skipped.push({ path: source, why: `over ${CARRY_LIMIT / 1024 / 1024} MB` });
      continue;
    }
    const note = dest.toLowerCase().endsWith(".md") ? carriedNote(readFileSync14(file, "utf8"), dest, build) : null;
    const to = note?.dest ?? dest;
    mkdirSync8(dirname9(join19(root, to)), { recursive: true });
    if (note) writeFileSync8(join19(root, to), note.text);
    else copyFileSync2(file, join19(root, to));
    written2.set(to, source);
  }
  if (written2.size) {
    const listed = gitTry(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "-z", "--", base], { raw: true });
    if (!listed.ok) throw new NexusError(`git ls-files failed: ${listed.err}`);
    const ignored = listed.out.split("\0").filter(Boolean);
    for (const path of ignored) {
      const source = written2.get(path);
      if (source === void 0) continue;
      rmSync4(join19(root, path), { force: true });
      written2.delete(path);
      skipped.push({ path: source, why: "git ignores it" });
    }
  }
  const carried = [...written2.keys()].sort();
  const sources = carried.map((p) => written2.get(p) ?? "").filter((s) => s !== "" && !kept.has(s));
  return { carried, skipped: skipped.sort((a, b) => a.path.localeCompare(b.path)), sources };
}
function pruneEmpty(dir, self) {
  if (!existsSync19(dir)) return;
  for (const e of readdirSync15(dir, { withFileTypes: true })) if (e.isDirectory()) pruneEmpty(join19(dir, e.name), true);
  if (self && readdirSync15(dir).length === 0) rmSync4(dir, { recursive: true, force: true });
}
function removeCarried(root, sources) {
  const left = [];
  for (const source of sources) {
    try {
      rmSync4(join19(root, source), { force: true });
    } catch {
      left.push(source);
    }
  }
  try {
    pruneEmpty(join19(root, SCRATCH), false);
    const workspaces = new Set(sources.filter((s) => !s.startsWith(`${SCRATCH}/`)).map((s) => s.split("/").slice(0, LEDGER_DIR.length + 1).join("/")));
    for (const ws of workspaces) pruneEmpty(join19(root, ws), true);
  } catch {
  }
  return left;
}

// core/decommission/record.ts
import { realpathSync as realpathSync2 } from "node:fs";
import { join as join20, resolve as resolve6, sep as sep5 } from "node:path";
function buildCommits(root, build) {
  const added = fileAddedCommit(root, `.build/${build}/build.json`);
  if (!added) throw new NexusError(`.build/${build}/build.json was never committed, so the build's first commit can't be found`);
  const base = revParse(root, `${added}^`);
  if (!base) throw new NexusError(`the commit that started build "${build}" (${added.slice(0, 7)}) has no parent, so there is nothing to compare the build with`);
  const final = revParse(root, "HEAD");
  if (!final) throw new NexusError("this checkout has no commit, so the build's last commit can't be found");
  return { base, final };
}
function commitLines(c) {
  return [`  base   ${c.base}`, `  final  ${c.final}`];
}
function samePath(a, b) {
  const norm = (p) => {
    let r = resolve6(p);
    try {
      r = realpathSync2.native(r);
    } catch {
    }
    r = r.split(sep5).join("/").replace(/[/]+$/, "");
    return process.platform === "win32" ? r.toLowerCase() : r;
  };
  return norm(a) === norm(b);
}
function gateState(root, build, b, gate) {
  if (!b.gates[gate]) return [`${gate} isn't open yet: open it with the final report attached (${skillCommand("decommission")} step 3), and the user answers it in the cockpit`];
  if (!b.gates[gate].read) return [`${gate} isn't applied yet: the user answers it in the cockpit, then run \`nexus gate apply ${gate}\``];
  if (readGate(root, build, gate).type !== "approve" || readAnswers(root, build, gate).decision === "approve") return [];
  const round = /^-(\d+)$/.exec(gate.slice(`decommission-${build}`.length))?.[1];
  return [`${gate} was sent back: revise the final report as its note says, then open decommission-${build}-${round ? Number(round) + 1 : 2}`];
}
function decommissionProblems(root, build, stage, harness = currentHarness()) {
  let b;
  try {
    b = readBuild(root, build);
  } catch (e) {
    return [e.message];
  }
  const problems = [];
  if (b.stage !== "close-out" || !finishApproved(root, build)) {
    problems.push(`build "${build}" isn't finished: its last phase (${currentPhase(b)}) must be in close-out, with its finish gate approved`);
  }
  const others = activeBuilds(root).filter((n) => n !== build);
  if (others.length) problems.push(`another build is still active here (${others.join(", ")}): decommission a build once no other is running`);
  const gate = currentDecommissionGate(Object.keys(b.gates), build);
  const unapplied = Object.entries(b.gates).filter(([n, g]) => !isDecommissionGate(n, build) && g.read === null).map(([n]) => n);
  if (unapplied.length) problems.push(`gates not applied yet: ${unapplied.join(", ")} (run \`nexus gate apply\` once the user answers each)`);
  if (stage === "apply") problems.push(...gateState(root, build, b, gate));
  const docs = join20(root, "docs");
  if (!isVault(docs)) problems.push("this repo has no docs/ vault (docs/_meta/classes/): set one up with `nexus init`");
  else {
    const { contract } = readRegistry(docs).registry;
    if (contract === null) problems.push("the vault's docs/_meta/contract.md is missing or unreadable: it names the contract the vault follows, and decommission needs one this nexus supports");
    else if (contract > CONTRACT_VERSION) problems.push(`the vault follows contract ${contract}; this nexus supports ${CONTRACT_VERSION}. Update nexus.`);
  }
  if (!insideGit(root)) return [...problems, "this folder isn't a git repository; decommission lands its changes as one commit"];
  const top = gitTry(root, ["rev-parse", "--show-toplevel"]);
  if (top.ok && !samePath(top.out, root)) return [...problems, `this folder isn't the repository root; decommission runs from ${top.out}`];
  const target = ruleTarget(harness);
  const rules = target === null ? null : target.prefix ? `${target.dir}/${target.prefix}*.md` : `${target.dir}/`;
  const mine = [`.build/${build}/`, BUILD_ATTRIBUTES, ...stage === "apply" ? ["docs/"] : []];
  const dirty = dirtyPaths(root, mine).filter((p) => !(stage === "apply" && isGeneratedRule(harness, p))).sort();
  if (dirty.length) {
    problems.push(stage === "check" ? `uncommitted changes outside .build/${build}/: ${dirty.join(", ")} (commit or move them first)` : rules === null ? `uncommitted changes outside docs/ and .build/${build}/: ${dirty.join(", ")} (commit or move them first: the decommission commit takes only those, and ${AGENTS_FILE}'s nexus rules section)` : `uncommitted changes outside docs/, ${rules} and .build/${build}/: ${dirty.join(", ")} (commit or move them first: the decommission commit takes only those three)`);
  }
  const ignored = git(root, ["ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--", `.build/${build}`], { env: { GIT_LITERAL_PATHSPECS: "1" } }).split("\0").filter(Boolean).sort();
  if (ignored.length) {
    problems.push(`git ignores these files in the build folder, so decommission would delete them for good: ${ignored.join(", ")}; move them out of the build folder, or stop ignoring them`);
  }
  const written2 = target === null ? AGENTS_FILE : `${target.dir}/`;
  if (gitTry(root, ["check-ignore", "-q", "--", written2]).ok) {
    problems.push(`git ignores ${written2}, where decommission writes the generated rule files; stop ignoring it first`);
  }
  try {
    buildCommits(root, build);
  } catch (e) {
    problems.push(e.message);
  }
  return problems;
}

// core/decommission/records.ts
import { existsSync as existsSync20, mkdirSync as mkdirSync9 } from "node:fs";
import { dirname as dirname10, join as join21 } from "node:path";
function readEntries(root, path) {
  const file = join21(root, path);
  if (!existsSync20(file)) return [];
  const data = readJson(file);
  const entries = typeof data === "object" && data !== null ? data.entries : void 0;
  if (!Array.isArray(entries)) throw new NexusError(`${path} isn't a log: it must be { "entries": [...] }`);
  return entries;
}
function merge(root, path, build, entries) {
  const others = readEntries(root, path).filter((e) => e["build"] !== build);
  if (!entries.length && !existsSync20(join21(root, path))) return 0;
  mkdirSync9(dirname10(join21(root, path)), { recursive: true });
  writeJson(join21(root, path), { entries: [...others, ...entries.map((e) => ({ build, ...e }))] });
  return entries.length;
}
function writeRecords(root, build, decisions) {
  const issues = readLog(root, build, "issues").entries.filter((e) => e.status === "open");
  return { decisions: merge(root, DECISIONS_LOG, build, decisions), issues: merge(root, ISSUES_LOG, build, issues) };
}

// core/decommission/apply.ts
function gateProblems(root, build) {
  const out = [];
  const snap = readSnapshot(root, build, { progress: false });
  const gate = currentDecommissionGate(snap.gates.map((g) => g.name), build);
  const request = readGate(root, build, gate);
  const rows = (request.items ?? []).map((i) => i.name).sort();
  const accepted = snap.guardrails.filter((g) => g.state === "accepted").map((g) => g.entry.name).sort();
  if (request.type === "approve" && accepted.length) {
    out.push(`the build has accepted guardrails (${accepted.join(", ")}): its decommission gate is a mark-list with a row for each`);
  } else if (request.type !== "approve" && rows.join("\n") !== accepted.join("\n")) {
    out.push(`${gate}'s rows (${rows.join(", ") || "none"}) aren't the build's accepted guardrails (${accepted.join(", ") || "none"}): the user decides on every one`);
  }
  const marks = readAnswers(root, build, gate).marks ?? {};
  for (const row of rows) {
    if (Object.hasOwn(marks, row) && marks[row] === "accepted" && !existsSync21(join22(root, RULE_NOTES, `${row}.md`))) {
      out.push(`${row} was accepted, but ${RULE_NOTES}/${row}.md doesn't exist: write its rule note`);
    }
  }
  if (!existsSync21(buildPath(root, build, ...reportDraft(build).split("/")))) {
    out.push(`the build has no final report: write .build/${build}/${reportDraft(build)}`);
  }
  out.push(...recordProblems(root, build));
  return out;
}
var stopped = (lines2) => new NexusError(["decommission apply stopped before changing anything:", ...lines2.map((l) => `- ${l}`)].join("\n"));
function applyDecommission(root, build, opts) {
  const at = resolve7(root);
  const harness = opts.harness ?? currentHarness();
  const problems = decommissionProblems(at, build, "apply", harness);
  if (!problems.length) problems.push(...gateProblems(at, build));
  if (problems.length) throw stopped(problems);
  const env = { ...opts.env ?? {}, GIT_LITERAL_PATHSPECS: "1" };
  const buildDir = `.build/${build}`;
  let doing = "archiving the documents";
  let staged = false;
  let done;
  let record3 = null;
  let carry = { carried: [], skipped: [], sources: [] };
  const lastBuild = readdirSync16(join22(at, ".build")).every((name) => name === build || name === ".gitattributes");
  const dirty = dirtyPaths(at, []);
  if (dirty.some((p) => p.startsWith(`${buildDir}/`) || p === BUILD_ATTRIBUTES)) {
    const paths = [buildDir, ...dirty.includes(BUILD_ATTRIBUTES) ? [BUILD_ATTRIBUTES] : []];
    git(at, ["add", "-A", "--", ...paths], { env });
    git(at, ["commit", "-q", "-m", `Record ${build} before decommission`, "--", ...paths], { env });
    record3 = revParse(at, "HEAD");
  }
  try {
    const archived2 = archiveDocuments(at, build);
    doing = "carrying the scratch folders";
    carry = carryScratch(at, build);
    doing = "writing the build's record";
    const buildRecord = writeBuildRecord(at, build, archived2, carry.carried);
    doing = "writing the decision and issue logs";
    const records = writeRecords(at, build, chosenDecisions(at, build));
    doing = "upgrading the vault";
    const up = planUpgrade(at, opts.standard);
    if (up.problems.length) throw new NexusError(up.problems.join("; "));
    applyUpgrade(at, up);
    doing = "generating rule files and hubs";
    const gen = planGenerate(at, harness);
    applyGenerate(at, gen);
    doing = "checking the vault";
    const blocks = checkVault(at).findings.filter((f) => f.level === "block");
    if (blocks.length) throw new NexusError(blocks.map((f) => `${f.file}${f.line === void 0 ? "" : `:${f.line}`}: ${f.message} (${f.rule})`).join("; "));
    doing = "committing";
    staged = true;
    const rules = harness === "claude-code" ? existsSync21(join22(at, RULES_DIR)) ? [RULES_DIR] : [] : [...gen.writes, ...gen.removes].filter((p) => !p.startsWith("docs/"));
    git(at, ["add", "-A", "--", "docs", ...rules], { env });
    git(at, ["rm", "-r", "-q", "-f", "--cached", "--", buildDir], { env });
    if (lastBuild) git(at, ["rm", "-q", "-f", "--cached", "--ignore-unmatch", "--", BUILD_ATTRIBUTES], { env });
    git(at, ["commit", "-q", "-m", `Decommission ${build}`], { env });
    done = { commit: revParse(at, "HEAD") ?? "", record: record3, buildRecord, archived: archived2, carried: carry.carried, skipped: carry.skipped, ...records, generated: [...gen.writes, ...gen.removes], upgraded: [...up.adds.map((a) => a.path), ...up.contract ? ["docs/_meta/contract.md"] : []] };
  } catch (e) {
    if (staged) gitTry(at, ["reset", "-q"], { env });
    throw new NexusError(`decommission apply stopped while ${doing} (${e.message}). The decommission wasn't committed and ${buildDir}/ is in place: fix it and run apply again, or discard the changes under docs/ with git.`);
  }
  const held = removeCarried(at, carry.sources);
  if (held.length) done = { ...done, held };
  try {
    rmSync5(join22(at, buildDir), { recursive: true, force: true, maxRetries: 2, retryDelay: 50 });
  } catch {
    return { ...done, left: buildDir };
  }
  if (lastBuild) {
    try {
      rmSync5(join22(at, BUILD_ATTRIBUTES), { force: true });
      if (readdirSync16(join22(at, ".build")).length === 0) rmSync5(join22(at, ".build"), { recursive: true, force: true });
    } catch {
    }
  }
  return done;
}

// core/doctor.ts
import { existsSync as existsSync22, readdirSync as readdirSync17, readFileSync as readFileSync15 } from "node:fs";
import { join as join23 } from "node:path";
function anchorTexts(a) {
  return typeof a.text === "string" ? [{ version: "", text: a.text }] : a.text;
}
var filled = (v) => typeof v === "string" && v.trim() !== "";
function alternativesProblem(text) {
  if (!Array.isArray(text)) return "text must be a string or a list of { version, text }";
  if (text.length === 0) return "its list of wordings is empty";
  const seen = /* @__PURE__ */ new Set();
  for (const [i, x] of text.entries()) {
    if (typeof x !== "object" || x === null) return `wording ${i + 1} must be an object`;
    const o = x;
    if (!filled(o.version) || !filled(o.text) || o.file !== void 0 && !filled(o.file)) return `wording ${i + 1} needs version and text (and file, if given, is a path)`;
    if (seen.has(o.version)) return `version ${o.version} is listed twice`;
    seen.add(o.version);
  }
  return null;
}
var START = "<!-- anchors:start -->";
var END = "<!-- anchors:end -->";
function anchorsFrom(doc) {
  const a = doc.indexOf(START);
  const b = doc.indexOf(END);
  if (a < 0 || b < a) throw new Error("reference/superpowers.md is missing its anchors block");
  const json = doc.slice(a + START.length, b).replace(/```json|```/g, "").trim();
  const data = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error("The anchors block must be a JSON array");
  return data.map((x, i) => {
    if (typeof x !== "object" || x === null) throw new Error(`anchor ${i + 1} must be an object`);
    const o = x;
    if (typeof o.file !== "string" || o.text === void 0 || typeof o.text === "string" && !filled(o.text) || typeof o.breaks !== "string") throw new Error("Each anchor needs file, text and breaks");
    if (typeof o.text === "string") return { file: o.file, text: o.text, breaks: o.breaks };
    const problem = alternativesProblem(o.text);
    if (problem) throw new Error(`Anchor in ${o.file}: ${problem}`);
    return { file: o.file, text: o.text, breaks: o.breaks };
  });
}
function readAnchors(file) {
  try {
    return anchorsFrom(readFileSync15(file, "utf8"));
  } catch (e) {
    throw new NexusError(`Could not read the Superpowers anchors from ${file}: ${e.message}`, 404);
  }
}
function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
function superpowersWhere(harness) {
  if (harness === "codex") return "$CODEX_HOME/plugins/cache/*/superpowers/ (~/.codex by default)";
  if (harness === "antigravity") return ".agents/plugins/superpowers/ in the workspace or ~/.gemini/config/plugins/superpowers/";
  return "~/.claude/plugins/cache/*/superpowers/";
}
function findSuperpowers(home, harness = currentHarness(), env = {}) {
  if (harness === "antigravity") {
    const dirs = [...env.root ? [join23(env.root, ".agents", "plugins", "superpowers")] : [], join23(home, ".gemini", "config", "plugins", "superpowers")];
    return dirs.find((d) => existsSync22(d)) ?? null;
  }
  const cache2 = harness === "codex" ? join23(env.codexHome ?? join23(home, ".codex"), "plugins", "cache") : join23(home, ".claude", "plugins", "cache");
  if (!existsSync22(cache2)) return null;
  const found = [];
  for (const market of readdirSync17(cache2, { withFileTypes: true })) {
    if (!market.isDirectory()) continue;
    const base = join23(cache2, market.name, "superpowers");
    if (!existsSync22(base)) continue;
    for (const v of readdirSync17(base, { withFileTypes: true })) {
      if (v.isDirectory() && /^\d+(\.\d+)*$/.test(v.name)) found.push({ dir: join23(base, v.name), version: v.name });
    }
  }
  found.sort((x, y) => compareVersions(y.version, x.version));
  return found[0]?.dir ?? null;
}
function checkAnchors(dir, anchors) {
  const flat = (s) => s.replace(/\s+/g, " ");
  const read2 = (rel) => {
    const file = join23(dir, rel);
    return existsSync22(file) ? flat(readFileSync15(file, "utf8")) : null;
  };
  return anchors.map((anchor) => {
    const matched = anchorTexts(anchor).find((t) => read2(t.file ?? anchor.file)?.includes(flat(t.text))) ?? null;
    return { anchor, ok: matched !== null, matched };
  });
}
function wallStrength(harness) {
  const name = HARNESS_NAMES[harness];
  if (harness === "codex") {
    return `Harness: ${name}. The wall is a PreToolUse hook, which Codex calls a guardrail, not an enforcement boundary: until you trust nexus's hooks in /hooks it doesn't run and writes go through. When the hook fails (an error, any exit code, a timeout or unreadable output) the tool call continues, so writes go through then too (codex-cli 0.162.0); nexus refuses only with an explicit deny, the one answer Codex holds to.`;
  }
  if (harness === "antigravity") {
    return `Harness: ${name}. The wall is a PreToolUse hook. When the hook fails (an error, non-zero exit, timeout or unreadable output), Antigravity fails open and writes go through (agy 1.5.25+); nexus refuses only with an explicit deny (exit 0). If the plugin's hooks don't load, writes go through.`;
  }
  return `Harness: ${name}. The wall is a PreToolUse hook; while a build is in progress, a hook that can't run refuses the write.`;
}

// core/status.ts
import { existsSync as existsSync25, readdirSync as readdirSync19 } from "node:fs";

// core/permits.ts
import { existsSync as existsSync24, readdirSync as readdirSync18 } from "node:fs";

// core/review-files.ts
import { existsSync as existsSync23, statSync as statSync7 } from "node:fs";
import { dirname as dirname11, join as join24 } from "node:path";
var REVIEWS_DIR = [".nexus", "reviews"];
var REVIEW_INDEX = "index.json";
function reviewsDir(root) {
  return join24(root, ...REVIEWS_DIR);
}
function findReviewsRoot(start) {
  for (let dir = start; ; ) {
    try {
      if (statSync7(reviewsDir(dir)).isDirectory()) return dir;
    } catch {
    }
    const parent = dirname11(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
function reviewPath(root, name, answers = false) {
  return join24(reviewsDir(root), `${name}${answers ? ".answers" : ""}.json`);
}
function readReviewIndex(root) {
  const file = join24(reviewsDir(root), REVIEW_INDEX);
  if (!existsSync23(file)) return {};
  const data = readJson(file);
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new NexusError(".nexus/reviews/index.json is invalid: not an object");
  const out = {};
  for (const [name, value] of Object.entries(data)) {
    if (!isReadableName(name)) throw new NexusError(`.nexus/reviews/index.json is invalid: "${name}" is not a review name`);
    const v = typeof value === "object" && value !== null ? value : null;
    const opened = v?.["opened"];
    const read2 = v?.["read"];
    if (typeof opened !== "string" || !(typeof read2 === "string" || read2 === null)) throw new NexusError(`.nexus/reviews/index.json is invalid at "${name}"`);
    out[name] = { opened, read: read2 };
  }
  return out;
}
function writeReviewIndex(root, index) {
  writeJson(join24(reviewsDir(root), REVIEW_INDEX), index);
}

// core/permits.ts
var PERMIT_MINUTES = 30;
function readValid(file, kind) {
  try {
    const data = readJson(file);
    return validate(kind, data).length ? null : data;
  } catch {
    return null;
  }
}
function openPermits(root, now) {
  const out = [];
  for (const build of listBuilds(root)) {
    const dir = buildPath(root, build, "gates");
    if (!existsSync24(dir)) continue;
    let reads;
    try {
      reads = Object.fromEntries(Object.entries(readBuild(root, build).gates).map(([k, v]) => [k, v.read]));
    } catch {
      continue;
    }
    let files;
    try {
      files = readdirSync18(dir);
    } catch (e) {
      throw new NexusError(`Can't read ${dir}: ${e.message}`);
    }
    for (const f of files.filter((n) => n.endsWith(".answers.json"))) {
      const gate = f.slice(0, -".answers.json".length);
      const request = readValid(gatePath(root, build, gate), "gate-request");
      const answers = readValid(gatePath(root, build, gate, true), "gate-answers");
      if (!request?.permit || !answers?.permit || request.type !== "approve" || answers.decision !== "approve") continue;
      if (checkAnswers(request, answers).length) continue;
      const submitted = Date.parse(answers.submitted);
      if (Number.isNaN(submitted) || submitted > now.getTime()) continue;
      const read2 = reads[gate] ?? null;
      if (read2 !== null && Date.parse(read2) >= submitted) continue;
      const until = submitted + PERMIT_MINUTES * 6e4;
      if (now.getTime() >= until) continue;
      out.push({ build, gate, target: answers.permit.target, change: answers.permit.change, until: new Date(until).toISOString() });
    }
  }
  out.push(...reviewPermits(root, now));
  return out;
}
function own(record3, key) {
  return record3 && Object.hasOwn(record3, key) ? record3[key] : void 0;
}
function reviewPermits(root, now) {
  const dir = reviewsDir(root);
  if (!existsSync24(dir)) return [];
  let index;
  try {
    index = readReviewIndex(root);
  } catch {
    return [];
  }
  let files;
  try {
    files = readdirSync18(dir);
  } catch {
    return [];
  }
  const out = [];
  for (const f of files.filter((n) => n.endsWith(".answers.json"))) {
    const name = f.slice(0, -".answers.json".length);
    const request = readValid(reviewPath(root, name), "gate-request");
    const answers = readValid(reviewPath(root, name, true), "gate-answers");
    if (request?.type !== "review" || !answers?.marks || !answers.targets) continue;
    if (checkAnswers(request, answers).length) continue;
    const submitted = Date.parse(answers.submitted);
    if (Number.isNaN(submitted) || submitted > now.getTime()) continue;
    const entry = own(index, name);
    if (!entry) continue;
    if (entry.read !== null && !(Date.parse(entry.read) < submitted)) continue;
    const until = submitted + PERMIT_MINUTES * 6e4;
    if (now.getTime() >= until) continue;
    for (const row of request.items ?? []) {
      const mark = own(answers.marks, row.name);
      if (mark !== "research" && mark !== "declined") continue;
      const change = mark === "declined" ? `Remove (review "${name}", row ${row.name})` : `Adjust: ${own(answers.notes, row.name) ?? "see the row"} (review "${name}", row ${row.name})`;
      for (const target of own(answers.targets, row.name) ?? []) out.push({ build: "", gate: `review:${name}`, target, change, until: new Date(until).toISOString() });
    }
  }
  return out;
}

// core/status.ts
var STEPS = ["guardrails", "scope", "spec", "plan", "finish"];
var time = (t) => Date.parse(t);
function phaseGates(root, build, b) {
  const phase = currentPhase(b);
  const started = phasesOf(b).find((p) => p.name === phase)?.started ?? b.created;
  const dir = buildPath(root, build, "gates");
  if (!existsSync25(dir)) return [];
  const names = readdirSync19(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".answers.json")).map((f) => f.slice(0, -".json".length)).sort();
  const gates = [];
  for (const name of names) {
    const request = readGate(root, build, name);
    if (Number.isNaN(time(request.opened))) throw new NexusError(`gates/${name}.json has an opened time that isn't a real date: ${request.opened}`);
    const mine = request.phase !== void 0 ? request.phase === phase : time(request.opened) >= time(started);
    if (!mine) continue;
    const answers = existsSync25(gatePath(root, build, name, true)) ? readAnswers(root, build, name) : null;
    const state = !answers ? "open" : b.gates[name]?.read ? "applied" : "answered";
    gates.push({ request, state, answers });
  }
  return gates;
}
function latest(gates, step, phase) {
  const byReopen = (a, b) => {
    const ra = reopenNumber(a.request.name, step, phase);
    const rb = reopenNumber(b.request.name, step, phase);
    return ra !== null && rb !== null ? ra - rb : a.request.name.localeCompare(b.request.name);
  };
  return gates.filter((g) => g.request.step === step).sort((a, b) => time(a.request.opened) - time(b.request.opened) || byReopen(a, b)).at(-1);
}
function reopenNumber(name, step, phase) {
  if (name === `${step}-${phase}`) return 1;
  const n = new RegExp(`^${step}-${phase}-(\\d+)$`).exec(name)?.[1];
  return n ? Number(n) : null;
}
function rowOf(gates, step, phase) {
  const g = latest(gates, step, phase);
  if (!g) return { step, gate: null, state: "not opened" };
  const decided = g.state === "applied" && g.request.type === "approve";
  const result = decided ? g.answers?.decision === "approve" ? "approved" : "sent back" : void 0;
  return { step, gate: g.request.name, state: g.state, ...result ? { result } : {} };
}
function reopenName(name, step, phase) {
  return `${step}-${phase}-${(reopenNumber(name, step, phase) ?? 1) + 1}`;
}
function applyLine(g, build, now) {
  const apply = `nexus gate apply ${g.request.name} --build ${build}`;
  const permit = g.answers?.decision === "approve" ? g.answers.permit : void 0;
  if (!permit) return `Apply it: ${apply}.`;
  const until = time(g.answers?.submitted ?? "") + PERMIT_MINUTES * 6e4;
  if (now.getTime() < until) return `Make the permitted change to ${permit.target} ("${permit.change}") now, then apply it: ${apply}.`;
  const when = Number.isNaN(until) ? "an unreadable time" : new Date(until).toISOString();
  return `The permit for ${permit.target} expired at ${when}. Apply it: ${apply}, and open a new permit gate if the change is still needed.`;
}
function nextStep(build, phase, stage, gates, rows, now) {
  const plan = skillCommand("plan");
  if (stage === "close-out") {
    return `Phase "${phase}" is closed and stays on its branch. Start the next phase with ${plan} ${build} <next phase>, or decommission the build with ${skillCommand("decommission")} ${build}.`;
  }
  const answered = gates.filter((g) => g.state === "answered").sort((a, b) => time(a.answers?.submitted ?? "") - time(b.answers?.submitted ?? ""));
  if (answered[0]) return applyLine(answered[0], build, now);
  const open = gates.filter((g) => g.state === "open").map((g) => g.request.name);
  if (open.length) return `${open.join(", ")} ${open.length === 1 ? "is" : "are"} waiting in the cockpit. Tell the user, and stop until they answer.`;
  const row = (step) => rows.find((r) => r.step === step);
  if (row("finish")?.result === "approved") return `nexus stage close-out --build ${build}, then commit the build folder on its branch (${plan} step 5).`;
  const sent = rows.find((r) => r.result === "sent back");
  if (sent?.gate) return `${sent.gate} was sent back. Revise per its note, then reopen it as ${reopenName(sent.gate, sent.step, phase)}.`;
  if (row("guardrails")?.state !== "applied" && row("scope")?.state !== "applied") return `${plan} step 2 (guardrails).`;
  if (row("scope")?.state !== "applied") return `${plan} step 3 (brainstorm, then the scope gate).`;
  if (row("spec")?.result !== "approved") return `${stage === "planning" ? `nexus stage plan --build ${build}, then ` : ""}${plan} step 3 (write the spec, then the spec gate).`;
  if (row("plan")?.result !== "approved") return `${plan} step 4 (plan).`;
  if (stage !== "build") return `nexus stage build --build ${build}, then execution (${plan} step 4).`;
  return `Continue execution; with the full suite green, ${plan} step 5 (finish).`;
}
function phaseStatus(root, build, now = /* @__PURE__ */ new Date()) {
  const b = readBuild(root, build);
  const phase = currentPhase(b);
  const branch = phasesOf(b).find((p) => p.name === phase)?.branch ?? b.branch;
  const gates = phaseGates(root, build, b);
  const rows = STEPS.map((step) => rowOf(gates, step, phase));
  return { build, phase, stage: b.stage, branch, rows, next: nextStep(build, phase, b.stage, gates, rows, now) };
}
function describeStatus(s) {
  const width = Math.max(...s.rows.map((r) => (r.gate ?? "-").length));
  const lines2 = [`${s.build} \xB7 phase ${s.phase} \xB7 stage ${s.stage} \xB7 branch ${s.branch}`];
  for (const r of s.rows) {
    lines2.push(`${r.step.padEnd(10)}  ${(r.gate ?? "-").padEnd(width)}  ${r.state}${r.result ? ` (${r.result})` : ""}`);
  }
  lines2.push(`Next: ${s.next}`);
  return lines2.join("\n");
}

// hooks/guard.ts
import { existsSync as existsSync26, readdirSync as readdirSync20, readFileSync as readFileSync16, statSync as statSync8 } from "node:fs";
import { hostname } from "node:os";
import { dirname as dirname12, join as join25, posix as posix2 } from "node:path";

// core/protect.ts
import { posix } from "node:path";
var DEFAULT_TARGETS = [
  { pattern: "CLAUDE.md", kind: "rules", base: "anywhere" },
  { pattern: "CLAUDE.local.md", kind: "rules", base: "anywhere" },
  { pattern: "AGENTS.md", kind: "rules", base: "anywhere" },
  // Codex loads a folder's AGENTS.override.md in place of its AGENTS.md.
  { pattern: "AGENTS.override.md", kind: "rules", base: "anywhere" },
  { pattern: ".claude/settings*.json", kind: "rules", base: "anywhere" },
  { pattern: ".claude/rules/**", kind: "rules", base: "anywhere" },
  { pattern: ".claude/projects/*/memory/**", kind: "rules", base: "home" },
  // The standing rules Codex and Antigravity load: a rule for one harness's sessions is a rule for any agent's.
  { pattern: "GEMINI.md", kind: "rules", base: "anywhere" },
  { pattern: ".agents/rules/**", kind: "rules", base: "anywhere" },
  { pattern: ".agents/hooks.json", kind: "rules", base: "anywhere" },
  // rules.json pulls in rule files from anywhere; .agent/ is the legacy rules folder, _agents/ and _agent/ older still.
  { pattern: ".agents/rules.json", kind: "rules", base: "anywhere" },
  // Workspace plugins (and the file that points at more) bring their own hooks and skills.
  { pattern: ".agents/plugins.json", kind: "rules", base: "anywhere" },
  { pattern: ".agents/plugins/**", kind: "rules", base: "anywhere" },
  { pattern: ".agent/rules/**", kind: "rules", base: "anywhere" },
  { pattern: "_agents/rules/**", kind: "rules", base: "anywhere" },
  { pattern: "_agent/rules/**", kind: "rules", base: "anywhere" },
  { pattern: ".codex/config.toml", kind: "rules", base: "anywhere" },
  { pattern: ".codex/AGENTS.override.md", kind: "rules", base: "home" },
  { pattern: ".gemini/config/**", kind: "rules", base: "home" },
  { pattern: ".nexus/config.json", kind: "rules", base: "root" },
  { pattern: ".build/*/gates/*.answers.json", kind: "answers", base: "root" },
  { pattern: ".nexus/reviews/*.answers.json", kind: "answers", base: "root" },
  { pattern: ".build/*/build.json", kind: "build", base: "root" },
  { pattern: ".build/*/plan.json", kind: "build", base: "root" },
  { pattern: "docs/superpowers/**", kind: "superpowers", base: "root" },
  // After docs/superpowers/: deleting docs/ itself is refused as the build's record, which never takes a permit.
  // The repo's permanent record that decommission writes; seeding, change entries and rule notes stay open.
  { pattern: "docs/governance/decisions.json", kind: "record", base: "root" },
  { pattern: "docs/governance/issues.json", kind: "record", base: "root" },
  { pattern: "docs/governance/builds/**", kind: "record", base: "root" },
  { pattern: "docs/_meta/**", kind: "rules", base: "root" }
];
var isAbsolute3 = (p) => /^[a-zA-Z]:\//.test(p) || p.startsWith("/");
var HOME_PREFIX = {
  posix: /^(?:~|\$HOME|\$\{HOME\})(?=\/|$)/,
  win: /^(?:~|\$home|\$\{home\}|\$env:userprofile|%userprofile%|\$userprofile)(?=\/|$)/i
};
function ancestorPatterns(full) {
  const segments = full.split("/");
  const out = [];
  for (let k = 1; k < segments.length; k++) {
    const prefix = segments.slice(0, k).join("/");
    if (prefix === "**") continue;
    out.push(globToRegExp(prefix === "" ? "/" : prefix));
  }
  return out;
}
function stripQuotes(raw2) {
  let p = raw2;
  for (let prev = ""; prev !== p; ) {
    prev = p;
    p = p.trim().replace(/^(['"])(.*)\1$/s, "$2");
  }
  return p;
}
var ownHost = (host, ctx) => {
  const h = host.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || !!ctx.hostname && h === ctx.hostname.toLowerCase();
};
function cwdDrive(ctx) {
  const cwd = ctx.cwd.replace(/\\/g, "/");
  const drive = /^([a-zA-Z]):/.exec(cwd) ?? /^\/([a-zA-Z])\//.exec(cwd);
  return drive?.[1]?.toLowerCase() ?? null;
}
function normalizePath(raw2, ctx) {
  let p = stripQuotes(raw2).replace(/\\/g, "/");
  const home = HOME_PREFIX[ctx.win ? "win" : "posix"].exec(p);
  if (home) p = ctx.home.replace(/\\/g, "/") + p.slice(home[0].length);
  if (ctx.win) {
    const device = /^\/\/[?.]\/(UNC\/)?/i.exec(p);
    if (device) p = (device[1] ? "//" : "") + p.slice(device[0].length);
    const adminShare = /^\/\/([^/]+)\/([a-zA-Z])\$(?:\/|$)/.exec(p);
    if (adminShare?.[1] && ownHost(adminShare[1], ctx)) p = `${adminShare[2]}:/${p.slice(adminShare[0].length)}`;
    const mounted = /^\/(?:cygdrive|mnt)\/([a-zA-Z])(?:\/|$)/i.exec(p);
    const msys = /^\/([a-zA-Z])(\/|$)/.exec(p);
    if (mounted) p = `${mounted[1]}:/${p.slice(mounted[0].length)}`;
    else if (msys) p = `${msys[1]}:/${p.slice(3)}`;
    else if (p.startsWith("/") && !p.startsWith("//")) {
      const drive = cwdDrive(ctx);
      if (drive) p = `${drive}:${p}`;
    }
    const relative13 = /^([a-zA-Z]):(?!\/)/.exec(p);
    if (relative13?.[1]) {
      const drive = relative13[1].toLowerCase();
      const rest = p.slice(2);
      p = drive === cwdDrive(ctx) ? `${normalizePath(ctx.cwd, { ...ctx, cwd: "/" })}/${rest}` : `${drive}:/${rest}`;
    }
  }
  if (!isAbsolute3(p)) p = `${normalizePath(ctx.cwd, { ...ctx, cwd: "/" })}/${p}`;
  if (ctx.win) p = p.split("/").map((s) => s === "." || s === ".." ? s : s.replace(/[. ]+$/, "")).join("/");
  p = posix.normalize(p);
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return ctx.fold ?? ctx.win ? p.toLowerCase() : p;
}
function pathReadings(raw2, ctx) {
  const first = normalizePath(raw2, ctx);
  const bare = stripQuotes(raw2).replace(/\\/g, "/");
  const drive = ctx.win ? cwdDrive(ctx) : null;
  if (!drive || !/^\/[a-zA-Z]\//.test(bare)) return [first];
  const second = normalizePath(`${drive}:${bare}`, ctx);
  return second === first ? [first] : [first, second];
}
function unmappable(raw2) {
  return /^\/\/[?.]\/(?:globalroot|volume\{)/i.test(stripQuotes(raw2).replace(/\\/g, "/"));
}
function escapeGlob(path) {
  return path.replace(/[*?[\]\\]/g, "\\$&");
}
function bracketEnd(glob, open) {
  let j = open + 1;
  if (glob[j] === "!" || glob[j] === "^") j++;
  if (glob[j] === "]") j++;
  for (; j < glob.length; j++) {
    if (glob[j] === "/") return -1;
    if (glob[j] === "]") return j;
  }
  return -1;
}
function globToRegExp(glob) {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i] ?? "";
    if (c === "\\" && i + 1 < glob.length) {
      out += (glob[++i] ?? "").replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      continue;
    }
    if (c === "*") {
      if (glob[i + 1] === "*") {
        const slash = glob[i + 2] === "/";
        out += slash ? "(?:.*/)?" : ".*";
        i += slash ? 2 : 1;
      } else out += "[^/]*";
    } else if (c === "?") out += "[^/]";
    else if (c === "[" && bracketEnd(glob, i) > 0) {
      const end = bracketEnd(glob, i);
      let body = glob.slice(i + 1, end);
      const negated = body.startsWith("!") || body.startsWith("^");
      if (negated) body = body.slice(1);
      out += `[${negated ? "^/" : ""}${body.replace(/[\\\]^]/g, "\\$&")}]`;
      i = end;
    } else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`, "s");
}
function configTargets(protect) {
  return protect.map((raw2) => {
    const p = raw2.replace(/\\/g, "/");
    if (p.startsWith("~/")) return { pattern: p.slice(2), kind: "rules", base: "home" };
    if (isAbsolute3(p)) return { pattern: p, kind: "rules", base: "absolute" };
    return { pattern: p.replace(/^\.\//, ""), kind: "rules", base: "root" };
  });
}
function compileTargets(targets, ctx) {
  const fold2 = ctx.fold ?? ctx.win;
  const pc = { cwd: "/", home: ctx.home, win: ctx.win, fold: fold2 };
  const root = normalizePath(ctx.root, pc);
  const home = normalizePath(ctx.home, pc);
  return targets.map((t) => {
    const dir = t.pattern.endsWith("/");
    const pattern = fold2 ? t.pattern.toLowerCase() : t.pattern;
    let full;
    if (t.base === "absolute") full = normalizePath(pattern, pc);
    else {
      const prefix = t.base === "anywhere" ? "**" : escapeGlob(t.base === "root" ? root : home);
      full = posix.normalize(`${prefix}/${pattern}`);
    }
    full = full.replace(/\/+$/, "");
    if (dir) full += "/**";
    return { kind: t.kind, pattern: t.pattern, full, re: globToRegExp(full), ancestors: ancestorPatterns(full) };
  });
}
function matchTail(tail, compiled2) {
  if (!tail) return null;
  return compiled2.find((c) => {
    const segments = c.full.split("/");
    for (let j = 0; j < segments.length; j++) {
      if (j > 0 && segments[j] === "**") continue;
      if (globToRegExp(segments.slice(j).join("/")).test(tail)) return true;
    }
    return false;
  }) ?? null;
}
function matchTarget(path, compiled2) {
  return compiled2.find((c) => c.re.test(path)) ?? null;
}
function matchAncestor(path, compiled2) {
  return compiled2.find((c) => c.ancestors.some((re) => re.test(path))) ?? null;
}

// core/shell.ts
var UNKNOWN = "\0";
function closingParen(line3, open) {
  let depth = 0;
  let quote = null;
  for (let j = open; j < line3.length; j++) {
    const c = line3[j];
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return j;
  }
  return line3.length;
}
function splitCommands(line3) {
  const commands = [];
  let words = [];
  let word = "";
  let inWord = false;
  let quote = null;
  const substitute = (inner) => {
    commands.push(...splitCommands(inner));
    word += UNKNOWN;
    inWord = true;
  };
  const endWord = () => {
    if (inWord) words.push(word);
    word = "";
    inWord = false;
  };
  const endCommand = () => {
    endWord();
    if (words.length) commands.push(words);
    words = [];
  };
  for (let i = 0; i < line3.length; i++) {
    const c = line3[i] ?? "";
    if (quote) {
      if (c === quote) quote = null;
      else if (quote === '"' && c === "$" && line3[i + 1] === "(") {
        const end = closingParen(line3, i + 1);
        substitute(line3.slice(i + 2, end));
        i = end;
      } else word += c;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      inWord = true;
      continue;
    }
    if (c === ">") {
      if (inWord && /^(\d+|&)$/.test(word)) {
        word = "";
        inWord = false;
      } else endWord();
      if (line3[i + 1] === ">") {
        i++;
        words.push(">>");
      } else {
        words.push(">");
        if (line3[i + 1] === "|") i++;
      }
      if (line3[i + 1] === "&") {
        i++;
        words.push("&");
      }
      continue;
    }
    if (c === "<") {
      endWord();
      words.push("<");
      continue;
    }
    if (c === "&" && line3[i + 1] === ">") {
      endWord();
      word = "&";
      inWord = true;
      continue;
    }
    if (c === "$" && line3[i + 1] === "(") {
      const end = closingParen(line3, i + 1);
      substitute(line3.slice(i + 2, end));
      i = end;
      continue;
    }
    if (c === "`") {
      const close = line3.indexOf("`", i + 1);
      const end = close < 0 ? line3.length : close;
      substitute(line3.slice(i + 1, end));
      i = end;
      continue;
    }
    if (c === "(" && !inWord && words.length > 0) {
      const end = closingParen(line3, i);
      substitute(line3.slice(i + 1, end));
      i = end;
      continue;
    }
    const standsAlone = !inWord && /^\s?$/.test(line3[i + 1] ?? "");
    if (c === "(" || c === ")" || (c === "{" || c === "}") && standsAlone) {
      endCommand();
      continue;
    }
    if (c === ";" || c === "\n" || c === "|" || c === "&") {
      endCommand();
      continue;
    }
    if (c === " " || c === "	" || c === "\r") {
      endWord();
      continue;
    }
    word += c;
    inWord = true;
  }
  endCommand();
  return commands;
}
var MAX_WRAPPER_DEPTH = 3;
var POWERSHELL_VALUE_PARAMS = /* @__PURE__ */ new Set(["-path", "-literalpath", "-filepath", "-destination", "-value", "-encoding", "-inputobject", "-newname", "-itemtype", "-type", "-name", "-target"]);
var SED_SCRIPT_FLAGS = /* @__PURE__ */ new Set(["-e", "-f", "--expression", "--file"]);
var PREFIX_COMMANDS = /* @__PURE__ */ new Set(["sudo", "command", "env", "time", "nohup", "exec", "xargs"]);
var ALL_OPERANDS = /* @__PURE__ */ new Set(["tee", "truncate", "rm", "del", "erase", "rmdir", "rd", "unlink", "touch", "remove-item", "ri"]);
var FIRST_OPERAND = /* @__PURE__ */ new Set(["set-content", "add-content", "clear-content", "out-file", "new-item", "rename-item", "sc", "ac", "clc", "ni", "rni", "ren"]);
var DESTINATION = /* @__PURE__ */ new Set(["cp", "mv", "install", "ln", "copy", "move", "copy-item", "move-item", "cpi", "mi"]);
var REMOVES = /* @__PURE__ */ new Set(["rm", "del", "erase", "rmdir", "rd", "unlink", "remove-item", "ri"]);
var RENAMES = /* @__PURE__ */ new Set(["rename-item", "rni", "ren"]);
var MOVES = /* @__PURE__ */ new Set(["mv", "move", "move-item", "mi"]);
var CMDLET_COPIES = /* @__PURE__ */ new Set(["copy-item", "move-item", "cpi", "mi", "copy", "move"]);
var TARGET_DIRECTORY_OPTIONS = ["-t", "--target-directory"];
var POSIX_SHELLS = /* @__PURE__ */ new Set(["bash", "sh", "zsh", "dash", "ksh"]);
var POWERSHELLS = /* @__PURE__ */ new Set(["pwsh", "powershell"]);
var POWERSHELL_ALIASES = /* @__PURE__ */ new Set(["rm", "del", "erase", "rmdir", "rd", "cp", "mv", "copy", "move", "ri", "sc", "ac", "ni", "rni", "ren", "clc", "cpi", "mi"]);
var VALUE_OPTIONS_BY_COMMAND = {
  touch: /* @__PURE__ */ new Set(["-t", "-d", "-r", "--date", "--reference"]),
  install: /* @__PURE__ */ new Set(["-m", "-o", "-g", "--mode", "--owner", "--group"]),
  truncate: /* @__PURE__ */ new Set(["-s", "-r", "--size", "--reference"])
};
function isPowerShellName(cmd) {
  return cmd.includes("-") || POWERSHELL_ALIASES.has(cmd);
}
function splitColonParams(args) {
  return args.flatMap((a) => {
    const m = /^(-[A-Za-z]+):(.+)$/.exec(a);
    const name = m?.[1];
    const value = m?.[2];
    return name !== void 0 && value !== void 0 ? [name, value] : [a];
  });
}
function positional(args, valueOptions) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? "";
    if (a.startsWith("-")) {
      if (valueOptions.has(a.toLowerCase())) i++;
      continue;
    }
    out.push(a);
  }
  return out;
}
function optionValue(args, names) {
  for (let i = 0; i < args.length - 1; i++) {
    if (names.includes((args[i] ?? "").toLowerCase())) return args[i + 1] ?? null;
  }
  return null;
}
function targetDirectory(args) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? "";
    if (a === "-t" || a === "--target-directory") return args[i + 1] ?? null;
    if (a.startsWith("--target-directory=")) return a.slice("--target-directory=".length);
  }
  return null;
}
function basenameOf(word) {
  const base = word.split(/[\\/]/).at(-1) ?? word;
  return base.toLowerCase().replace(/\.exe$/, "");
}
var SHELL_KEYWORDS = /* @__PURE__ */ new Set(["do", "then", "else", "elif", "if", "while", "until", "!"]);
var PREFIX_VALUE_OPTIONS = {
  sudo: /* @__PURE__ */ new Set(["-u", "-g", "-C", "-h", "-p", "-U", "-D", "-r", "-t", "-T"]),
  xargs: /* @__PURE__ */ new Set(["-n", "-L", "-P", "-s", "-d", "-E", "-a"]),
  env: /* @__PURE__ */ new Set(["-u", "-C", "-S"]),
  time: /* @__PURE__ */ new Set(["-f", "-o"])
};
function xargsReplace(option, next) {
  if (option === "-I") return next === void 0 ? null : { replace: next, takesNext: true };
  if (option.startsWith("-I")) return { replace: option.slice(2), takesNext: false };
  if (option === "-i" || option === "--replace") return { replace: "{}", takesNext: false };
  if (option.startsWith("--replace=")) return { replace: option.slice("--replace=".length), takesNext: false };
  if (option.startsWith("-i")) return { replace: option.slice(2), takesNext: false };
  return null;
}
function commandStart(rest) {
  let k = 0;
  let replace = null;
  while (k < rest.length) {
    const w = rest[k] ?? "";
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w) || SHELL_KEYWORDS.has(w)) k++;
    else if (PREFIX_COMMANDS.has(basenameOf(w))) {
      const prefix = basenameOf(w);
      const values = PREFIX_VALUE_OPTIONS[prefix] ?? /* @__PURE__ */ new Set();
      k++;
      while ((rest[k] ?? "").startsWith("-")) {
        const option = rest[k] ?? "";
        k++;
        if (option === "--") break;
        const set = prefix === "xargs" ? xargsReplace(option, rest[k]) : null;
        if (set) {
          replace = set.replace;
          if (set.takesNext) k++;
        } else if (values.has(option)) k++;
      }
    } else break;
  }
  return { k, replace };
}
function sedTargets(args) {
  let inPlace = false;
  let scripted = false;
  const operands = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? "";
    if (SED_SCRIPT_FLAGS.has(a)) {
      scripted = true;
      i++;
    } else if (a.startsWith("--expression=") || a.startsWith("--file=")) scripted = true;
    else if (a === "--in-place" || a.startsWith("--in-place=")) inPlace = true;
    else if (a.startsWith("--")) continue;
    else if (a.length > 1 && a.startsWith("-")) {
      if (/^-[A-Za-z]*i/.test(a)) inPlace = true;
      if (/^-[A-Za-z]*[ef]$/.test(a)) {
        scripted = true;
        i++;
      }
    } else operands.push(a);
  }
  if (!inPlace) return [];
  return scripted ? operands : operands.slice(1);
}
function wrappedCommand(cmd, args) {
  if (POSIX_SHELLS.has(cmd)) {
    const at = args.findIndex((a) => /^-[A-Za-z]*c[A-Za-z]*$/.test(a));
    return at >= 0 ? args[at + 1] ?? null : null;
  }
  if (POWERSHELLS.has(cmd)) {
    const at = args.findIndex((a) => ["-command", "-c"].includes(a.toLowerCase()));
    return at >= 0 ? args.slice(at + 1).join(" ") : null;
  }
  if (cmd === "cmd") {
    const at = args.findIndex((a) => ["/c", "/k"].includes(a.toLowerCase()));
    return at >= 0 ? args.slice(at + 1).join(" ") : null;
  }
  return null;
}
var written = (paths, removes = false) => paths.map((path) => ({ path, removes }));
function commandTargets(cmd, rawArgs) {
  const powerShell = isPowerShellName(cmd);
  const args = powerShell ? splitColonParams(rawArgs) : rawArgs;
  const valueOptions = powerShell ? POWERSHELL_VALUE_PARAMS : VALUE_OPTIONS_BY_COMMAND[cmd] ?? /* @__PURE__ */ new Set();
  const pathParam = optionValue(args, ["-path", "-literalpath", "-filepath"]);
  const lists = (paths) => powerShell ? paths.flatMap((p) => p.split(",").filter(Boolean)) : paths;
  if (cmd === "sed") return written(sedTargets(args));
  if (ALL_OPERANDS.has(cmd)) return written(lists([...pathParam ? [pathParam] : [], ...positional(args, valueOptions)]), REMOVES.has(cmd));
  if (FIRST_OPERAND.has(cmd)) {
    const operands = positional(args, valueOptions);
    const path = pathParam ?? operands[0];
    if (!path) return [];
    const name = cmd === "new-item" || cmd === "ni" ? optionValue(args, ["-name"]) : null;
    if (name) return written(lists([path]).map((p) => joined(p, name)));
    if (!RENAMES.has(cmd)) return written(lists([path]));
    const newName = optionValue(args, ["-newname"]) ?? (pathParam ? operands[0] : operands[1]);
    const folder = path.replace(/[^\\/]*[\\/]*$/, "");
    if (newName === void 0 || newName === null) return written([path], true);
    const target = /[\\/]/.test(newName) ? newName : folder + newName;
    return [...written([path], true), ...target ? written([target]) : []];
  }
  if (DESTINATION.has(cmd)) {
    const operands = positional(args, /* @__PURE__ */ new Set([...valueOptions, ...TARGET_DIRECTORY_OPTIONS]));
    const directory = targetDirectory(args);
    const named = directory ?? optionValue(args, ["-destination"]);
    const dest = named ?? operands.at(-1);
    const sources = lists([...pathParam ? [pathParam] : [], ...named === null ? operands.slice(0, -1) : operands]);
    if (!dest) return written(MOVES.has(cmd) ? sources : [], true);
    const folder = directory !== null || /[\\/]$/.test(dest) || sources.length > 1;
    const contents = args.some((a) => a === "--no-target-directory" || /^-[a-zA-Z]{0,4}T[a-zA-Z]{0,4}$/.test(a));
    const tree = cmd !== "ln" && cmd !== "install";
    const recurses = (a) => a.length >= 4 && "-recurse".startsWith(a.toLowerCase()) || !CMDLET_COPIES.has(cmd) && (/^--(?:recursive|archive)$/.test(a) || /^-[a-zA-Z]{1,4}$/.test(a) && /[rRa]/.test(a.slice(1)) && !POWERSHELL_VALUE_PARAMS.has(a.toLowerCase()));
    const recursive = tree && args.some(recurses);
    return [...written(MOVES.has(cmd) ? sources : [], true), ...written([dest]), { copy: { sources, dest, folder, contents, tree, recursive } }];
  }
  return [];
}
var CD = /* @__PURE__ */ new Set(["cd", "chdir", "set-location", "sl"]);
var PUSHD = /* @__PURE__ */ new Set(["pushd", "push-location"]);
var POPD = /* @__PURE__ */ new Set(["popd", "pop-location"]);
function anchored(path) {
  return /^(?:[a-zA-Z]:|[\\/]|~|\$home\b|\$\{home\}|\$env:userprofile\b|%userprofile%)/i.test(path);
}
function under3(dir, path) {
  return dir === null || anchored(path) ? path : `${dir}/${path}`;
}
function rebase(p, dir) {
  if (dir === null) return p;
  if ("copy" in p) return { copy: { ...p.copy, sources: p.copy.sources.map((s) => under3(dir, s)), dest: under3(dir, p.copy.dest) } };
  return { path: under3(dir, p.path), removes: p.removes };
}
function writeTargets(line3, depth, start) {
  const targets = [];
  const subshell = /[(`]/.test(line3);
  let dir = start;
  const stack = [];
  const add2 = (found) => {
    for (const p of found) {
      if (subshell && dir !== start) targets.push(rebase(p, start));
      targets.push(rebase(p, dir));
    }
  };
  for (const words of splitCommands(line3)) {
    const rest = [];
    const redirects = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i] ?? "";
      if (w === ">" || w === ">>") {
        const next = words[i + 1];
        if (next === "&") {
          i += 2;
          continue;
        }
        if (next !== void 0) redirects.push({ path: next, removes: false });
        i++;
        continue;
      }
      if (w === "<") {
        i++;
        continue;
      }
      rest.push(w);
    }
    add2(redirects);
    const { k, replace } = commandStart(rest);
    const cmd = basenameOf(rest[k] ?? "");
    const args = rest.slice(k + 1).map((a) => replace ? a.split(replace).join(UNKNOWN) : a);
    if (CD.has(cmd) || PUSHD.has(cmd)) {
      const operands = positional(args.filter((a) => a.toLowerCase() !== "/d"), POWERSHELL_VALUE_PARAMS);
      const target = optionValue(args, ["-path", "-literalpath"]) ?? (operands.length === 1 ? operands[0] : void 0);
      if (PUSHD.has(cmd)) stack.push(dir);
      dir = args.includes("-") || target === void 0 ? UNKNOWN : under3(dir, target);
      continue;
    }
    if (POPD.has(cmd)) {
      dir = stack.length ? stack.pop() ?? null : UNKNOWN;
      continue;
    }
    const wrapped = wrappedCommand(cmd, args);
    if (wrapped !== null) {
      if (depth < MAX_WRAPPER_DEPTH) targets.push(...writeTargets(wrapped, depth + 1, dir));
      continue;
    }
    add2(commandTargets(cmd, args));
  }
  return targets;
}
function assignedNames(line3) {
  const out = /* @__PURE__ */ new Set();
  const patterns = [
    /(?:^|[\s;&|(])(?:export\s+|local\s+|declare\s+(?:-\w+\s+)*)?([A-Za-z_]\w*)=/g,
    /\$(?:env:)?([A-Za-z_]\w*)\s*=(?!=)/gi,
    /\bfor\s+([A-Za-z_]\w*)\s+in\b/g,
    /\bforeach\s*\(\s*\$([A-Za-z_]\w*)/gi,
    /\bread\s+(?:-\w+\s+)*([A-Za-z_]\w*)/g,
    /\bset\s+([A-Za-z_]\w*)=/gi
  ];
  for (const re of patterns) for (const m of line3.matchAll(re)) if (m[1]) out.add(m[1].toLowerCase());
  if (/\b(?:cd|chdir|pushd|popd|set-location|push-location|pop-location|sl)\b/i.test(line3)) out.add("pwd");
  return out;
}
var VARIABLE = /\$\{([A-Za-z_]\w*)\}|\$env:([A-Za-z_]\w*)|\$([A-Za-z_]\w*)|%([A-Za-z_]\w*)%/gi;
var HOME_NAMES = /* @__PURE__ */ new Set(["home", "userprofile"]);
var UNLISTED = `${UNKNOWN}/${UNKNOWN}`;
function resolveVariables(path, opts, assigned) {
  const env = opts.env ?? {};
  const lookup = (name) => {
    if (assigned.has(name.toLowerCase())) return void 0;
    if (env[name] !== void 0) return env[name];
    if (!opts.win) return void 0;
    const key = Object.keys(env).find((k) => k.toLowerCase() === name.toLowerCase());
    return key === void 0 ? void 0 : env[key];
  };
  return path.replace(VARIABLE, (whole, braced, envName, plain, percent, at) => {
    const name = braced ?? envName ?? plain ?? percent ?? "";
    if (at === 0 && HOME_NAMES.has(name.toLowerCase())) return whole;
    return lookup(name) ?? UNKNOWN;
  });
}
var joined = (base, rel) => /[\\/]$/.test(base) ? base + rel : `${base}/${rel}`;
function landings(copy, resolve19, opts) {
  const dest = resolve19(copy.dest);
  const into = copy.folder || dest.includes(UNKNOWN) || (opts.isFolder?.(dest) ?? false);
  const paths = /* @__PURE__ */ new Set();
  for (const raw2 of copy.sources) {
    const source = resolve19(raw2);
    const glob = !source.includes(UNKNOWN) && /[*?[]/.test(source) && opts.expand;
    const items = glob ? opts.expand?.(source) ?? [UNKNOWN] : [source];
    for (const item of items) {
      const name = item.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1) ?? item;
      const contents = copy.contents || name === "." || name === "..";
      const bases = /* @__PURE__ */ new Set([contents || !into ? dest : joined(dest, name), ...copy.contents && into && !/^\.\.?$/.test(name) ? [joined(dest, name)] : []]);
      for (const base of bases) paths.add(base);
      if (item.includes(UNKNOWN)) {
        if (copy.recursive) paths.add(joined(dest, UNLISTED));
        continue;
      }
      if (!copy.tree || !(contents || (opts.isFolder?.(item) ?? false))) continue;
      const files = opts.list?.(item) ?? null;
      for (const base of bases) {
        if (files === null) paths.add(joined(base, UNLISTED));
        else for (const f of files) paths.add(joined(base, f));
      }
    }
  }
  paths.delete(dest);
  return [...paths].map((path) => ({ path, removes: false }));
}
function shellWrites(line3, opts = {}) {
  const assigned = assignedNames(line3);
  const resolve19 = (p) => resolveVariables(p, opts, assigned);
  const out = [];
  for (const p of writeTargets(line3, 0, null)) {
    if ("copy" in p) out.push(...landings(p.copy, resolve19, opts));
    else out.push({ path: resolve19(p.path), removes: p.removes });
  }
  return out;
}
var HTTP_CLIENT = /\b(?:curl|wget|invoke-webrequest|iwr|invoke-restmethod|irm|fetch)\b/;
var GIT_FETCH = /\bgit[ \t]+fetch\b/g;
function postsGateAnswers(line3) {
  const text = line3.toLowerCase();
  if (!HTTP_CLIENT.test(text.replace(GIT_FETCH, ""))) return false;
  return text.includes("nexus-token") || (text.includes("/gates/") || text.includes("/reviews/")) && text.includes("/answers");
}

// hooks/guard.ts
var FILE_FIELDS = { Write: "file_path", Edit: "file_path", MultiEdit: "file_path", NotebookEdit: "notebook_path" };
var SHELL_TOOLS = /* @__PURE__ */ new Set(["Bash", "PowerShell", "Monitor"]);
var GATE_ANSWERS = DEFAULT_TARGETS.filter((t) => t.kind === "answers" && t.pattern.startsWith(`${BUILD_DIR}/`));
function isFolder(path) {
  try {
    return statSync8(path).isDirectory();
  } catch {
    return false;
  }
}
function deny(reason2) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason2 } });
}
function writesOf(tool, input, shell) {
  const field = FILE_FIELDS[tool];
  if (field) {
    const v = input[field];
    return typeof v === "string" && v ? [{ path: v, removes: false }] : [];
  }
  if (SHELL_TOOLS.has(tool)) {
    const command = input["command"];
    return typeof command === "string" ? shellWrites(command, shell) : [];
  }
  return [];
}
function literalOf(entry) {
  const e = entry.toLowerCase().replace(/\\/g, "/").replace(/^(?:~\/|\.\.?\/)+/, "");
  const first = e.search(/[*?[]/);
  const last = Math.max(e.lastIndexOf("*"), e.lastIndexOf("?"), e.lastIndexOf("]"));
  const literal = first < 0 ? e : e.slice(0, first) || e.slice(last + 1);
  return /[a-z0-9]/.test(literal) ? literal : "";
}
function longestLiteral(pattern) {
  return pattern.toLowerCase().split(/[*?[\]]+/).reduce((a, b) => b.length > a.length ? b : a, "");
}
var FALLBACK = [
  .../* @__PURE__ */ new Set([
    ...["claude.md", "agents.md", ".claude/", "memory/", ".answers.json", "build.json", "plan.json", "docs/superpowers", ".nexus/"],
    ...DEFAULT_TARGETS.map((t) => longestLiteral(t.pattern))
  ])
];
function fallbackTargets(cwd) {
  const out = [...FALLBACK];
  try {
    const root = typeof cwd === "string" && cwd ? findBuildRoot(cwd) : null;
    if (!root) return out;
    const config = JSON.parse(readFileSync16(join25(root, CONFIG_FILE), "utf8"));
    const protect = typeof config === "object" && config !== null ? config["protect"] : null;
    if (Array.isArray(protect)) {
      for (const entry of protect) {
        const literal = typeof entry === "string" ? literalOf(entry) : "";
        if (literal) out.push(literal);
      }
    }
  } catch {
  }
  return out;
}
function rawInputOf(toolInput) {
  try {
    return JSON.stringify(toolInput ?? "").toLowerCase().replace(/\\\\/g, "/");
  } catch {
    return "";
  }
}
function unknownTail(raw2, fold2) {
  const segments = raw2.replace(/\\/g, "/").split("/");
  let last = -1;
  segments.forEach((s, i) => {
    if (s.includes(UNKNOWN)) last = i;
  });
  const tail = posix2.normalize(segments.slice(last + 1).join("/") || ".");
  if (tail === "." || tail === ".." || tail.startsWith("../")) return "";
  return fold2 ? tail.toLowerCase() : tail;
}
function buildRootsInside(folder) {
  const out = [];
  try {
    if (existsSync26(join25(folder, BUILD_DIR))) out.push(folder);
    for (const e of readdirSync20(folder, { withFileTypes: true })) {
      if (e.isDirectory() && existsSync26(join25(folder, e.name, BUILD_DIR))) out.push(join25(folder, e.name));
    }
  } catch {
  }
  return out;
}
function holdsBuild(start) {
  for (let r = findBuildRoot(start); r; ) {
    try {
      if (listBuilds(r).length) return true;
    } catch {
      return true;
    }
    const up = dirname12(r);
    r = up === r ? null : findBuildRoot(up);
  }
  return false;
}
function anyActive(root) {
  try {
    return activeBuilds(root).length > 0;
  } catch {
    return true;
  }
}
function conceptRefusal(root, path, removes, ctx, active, glob) {
  const prefix = normalizePath(join25(root, BUILD_DIR), { ...ctx, cwd: "/" }) + "/";
  if (!path.startsWith(prefix)) return null;
  const [build, area] = path.slice(prefix.length).split("/");
  if (!build || area !== "concepts") return null;
  const fold2 = ctx.fold ?? ctx.win;
  if (!active.includes("*") && !active.some((a) => (fold2 ? a.toLowerCase() : a) === build)) return null;
  let pages;
  try {
    pages = openedPages(root, build);
  } catch {
    return `nexus can't read the gates of build "${build}", so it refused a write to its concept pages. Check the build's gates/ folder.`;
  }
  const opened = pages.find((p) => {
    const target = normalizePath(join25(root, BUILD_DIR, build, p.page), { ...ctx, cwd: "/" });
    return target === path || removes && target.startsWith(path + "/") || (glob?.test(target) ?? false);
  });
  if (!opened) return null;
  const page = posix2.normalize(opened.page.replace(/\\/g, "/"));
  return `${page} is in round "${opened.title}" already. Write the next round's pages as new files.`;
}
var GLOB_CHARS = /[*?[]/;
var GLOB_CAP = 2e3;
function listFiles2(folder, cap = GLOB_CAP) {
  const out = [];
  const walk = (dir, rel) => {
    let entries;
    try {
      entries = readdirSync20(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    for (const e of entries) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      out.push(path);
      if (out.length > cap) return false;
      if (e.isDirectory() && !walk(join25(dir, e.name), path)) return false;
    }
    return true;
  };
  return walk(folder, "") ? out : null;
}
var PLACEHOLDER = "nexus-unknown-part";
function globHead(glob) {
  const segments = glob.split("/");
  const at = segments.findIndex((s) => GLOB_CHARS.test(s));
  const head = segments.slice(0, at < 0 ? segments.length : at).join("/");
  return /^[a-zA-Z]:$/.test(head) || head === "" ? `${head}/` : head;
}
function expandGlob(glob, fold2, cap = GLOB_CAP, dots = true, literal = "") {
  const [head = "", ...segments] = literal ? [literal, ...glob ? glob.split("/") : []] : glob.split("/");
  let bases = [head];
  for (const segment of segments) {
    if (!GLOB_CHARS.test(segment)) {
      bases = bases.map((b) => `${b}/${segment}`);
      continue;
    }
    if (segment.includes("**")) return null;
    const re = globToRegExp(segment);
    const next = [];
    for (const base of bases) {
      let names;
      try {
        names = readdirSync20(base === "" ? "/" : /^[a-zA-Z]:$/.test(base) ? `${base}/` : base);
      } catch {
        continue;
      }
      for (const name of names) {
        const seen = fold2 ? name.toLowerCase() : name;
        if (seen === segment) {
          next.push(`${base}/${seen}`);
          continue;
        }
        if (!dots && name.startsWith(".") && !segment.startsWith(".")) continue;
        if (re.test(seen)) next.push(`${base}/${seen}`);
      }
      if (next.length > cap) return null;
    }
    bases = next;
  }
  return bases;
}
function globsFor(ctx, dots, roots = []) {
  const fold2 = ctx.fold ?? ctx.win;
  const heads = [ctx.cwd, ctx.home, ...roots].filter((p) => !!p).map((p) => normalizePath(p, { ...ctx, cwd: "/" })).sort((a, b) => b.length - a.length);
  const split = (path) => {
    for (const h of heads) {
      if (h.length > 1 && (path === h || path.startsWith(h + "/"))) return { head: h, rest: path.slice(h.length + 1) };
    }
    return { head: "", rest: path };
  };
  return {
    has: (path) => GLOB_CHARS.test(split(path).rest),
    expand: (path) => {
      const { head, rest } = split(path);
      return expandGlob(rest, fold2, GLOB_CAP, dots, head);
    },
    head: (path) => {
      const { head, rest } = split(path);
      const inner = globHead(rest);
      return head ? rest === "" || inner === "/" ? head : `${head}/${inner}` : inner;
    },
    regex: (path) => {
      const { head, rest } = split(path);
      return globToRegExp(head ? `${escapeGlob(head)}/${rest}` : path);
    }
  };
}
function reason(kind, build, target) {
  if (kind === "answers") return "Only the cockpit writes gate answers. Wait for the user to answer in the cockpit.";
  if (kind === "build") return `Build state changes only through nexus commands (\`nexus stage\`, \`nexus phase\`, \`nexus gate apply\`, \`nexus plan index\`, \`nexus ledger import\`), never by editing ${target}. Close-out needs the user's approval of the phase's finish gate in the cockpit.`;
  if (kind === "superpowers") return `This build's specs and plans go to .build/${build}/documents/specs/ and documents/plans/, not docs/superpowers/.`;
  if (kind === "record" && /governance[\\/]+builds[\\/]/i.test(target)) return `A build's record (${target}) is written at decommission, from its final report: draft it as .build/${build}/documents/reports/${build} final report.md.`;
  if (kind === "record") return `The repo's permanent record (${target}) is written at decommission, from the build's record: log it in .build/${build}/ with \`nexus log add\` instead.`;
  return `Permanent rules can't change during build "${build}" (${target}). Propose it with \`nexus guardrail propose\`, or ask the user to approve the change at a gate with a permit.`;
}
var REVIEW_FILE = /(?:^|\/)\.nexus\/reviews\/(?:[^/]*\.answers\.json|index\.json)$/;
var REVIEW_FOLDER = /(?:^|\/)\.nexus(?:\/reviews)?$/;
var REVIEW_INSIDE = /(?:^|\/)\.nexus\/reviews\//;
var REVIEW_REASON = "Only the cockpit writes review answers, and only `nexus review` commands change .nexus/reviews/index.json. Wait for the user to answer the review in the cockpit's Repo view.";
var REVIEW_FOLDER_REASON = `${REVIEW_REASON} nexus creates .nexus/reviews/ itself (\`nexus review open\`): don't create, link or copy over it.`;
var reviewDeleteReason = (raw2) => `Deleting ${raw2} would remove the repo's reviews and their answers. Remove only a review's request file, if you mean to withdraw it.`;
var unlistedReason = (folder) => `nexus can't list the files this copies into ${folder}, and they could place review answers. ${REVIEW_REASON}`;
function unlistedFolder(raw2) {
  return /^(.*)[\\/]\u0000\/\u0000$/s.exec(raw2)?.[1] ?? null;
}
function unknownReviewPath(raw2, mentionsNexus) {
  const seen = raw2.replace(/\\/g, "/").toLowerCase();
  const visible = seen.split(UNKNOWN).join("");
  if (REVIEW_INSIDE.test(visible)) return true;
  const segments = seen.split("/");
  if (segments.some((s, j) => s === UNKNOWN && segments[j - 1] === ".nexus")) return true;
  const tail = seen.slice(seen.lastIndexOf(UNKNOWN) + 1);
  if (tail.endsWith(".answers.json")) return true;
  const reviewsNamed = mentionsNexus || visible.includes(".nexus");
  if (!/(?:^|\/)index\.json$/.test(tail) && tail !== ".json") return false;
  return reviewsNamed || /(?:^|\/)reviews\/index\.json$/.test(tail);
}
function reviewGuard(input, ctx) {
  if (input.command !== null && postsGateAnswers(input.command)) {
    const line3 = input.command.toLowerCase();
    if (line3.includes("/reviews/") && line3.includes("/answers") || findReviewsRoot(ctx.cwd) !== null) {
      return deny("Only the user answers reviews, in the cockpit's Repo view. Never post answers or read the page token yourself: tell the user the review is waiting.");
    }
  }
  const mentionsNexus = input.command?.toLowerCase().replace(/\\/g, "/").includes(".nexus") ?? false;
  const reviewsRoot = findReviewsRoot(ctx.cwd);
  const holding = reviewsRoot === null ? null : normalizePath(reviewsRoot, { ...ctx, cwd: "/" });
  const globs = globsFor(ctx, input.dots ?? true, [reviewsRoot]);
  const holds = (path) => holding !== null && (holding === path || holding.startsWith(path === "/" ? "/" : path + "/")) || isFolder(join25(path, ...REVIEWS_DIR));
  const reaches = (path) => holds(path) || REVIEW_FOLDER.test(path.toLowerCase()) || REVIEW_INSIDE.test(path.toLowerCase());
  const queue = [...input.writes];
  for (let i = 0; i < queue.length; i++) {
    const { path: raw2, removes, expanded } = queue[i] ?? { path: "", removes: false };
    const unlisted = unlistedFolder(raw2);
    if (unlisted !== null) {
      if (unlisted.includes(UNKNOWN)) {
        if (mentionsNexus) return deny(unlistedReason(unlisted.split(UNKNOWN).join("\u2026")));
      } else if (!unmappable(unlisted) && pathReadings(unlisted, ctx).some(reaches)) return deny(unlistedReason(unlisted));
      continue;
    }
    if (raw2.includes(UNKNOWN)) {
      if (unknownReviewPath(raw2, mentionsNexus)) return deny(REVIEW_REASON);
      continue;
    }
    if (unmappable(raw2)) continue;
    for (const path of pathReadings(raw2, ctx)) {
      const p = path.toLowerCase();
      if (REVIEW_FILE.test(p)) return deny(REVIEW_REASON);
      if (REVIEW_FOLDER.test(p)) {
        if (removes) return deny(reviewDeleteReason(raw2));
        if (p.endsWith("/reviews") || !isFolder(path)) return deny(REVIEW_FOLDER_REASON);
      }
      if (globs.has(path) && !expanded) {
        if (!removes && REVIEW_INSIDE.test(p)) return deny(REVIEW_REASON);
        if (removes && REVIEW_INSIDE.test(p)) return deny(reviewDeleteReason(raw2));
        const files = globs.expand(path);
        if (files === null) queue.push({ path: globs.head(path), removes: true, expanded: true });
        else queue.push(...files.map((f) => ({ path: f, removes, expanded: true })));
        continue;
      }
      if (removes && holds(path)) return deny(reviewDeleteReason(raw2));
    }
  }
  return "";
}
function runGuard(input, opts) {
  try {
    if (typeof input.cwd !== "string" || !input.cwd) return "";
    const tool = typeof input.tool_name === "string" ? input.tool_name : "";
    const toolInput = typeof input.tool_input === "object" && input.tool_input !== null ? input.tool_input : {};
    const command = SHELL_TOOLS.has(tool) ? toolInput["command"] : null;
    const answering = typeof command === "string" && postsGateAnswers(command);
    const env = { ...opts.env ?? process.env, PWD: input.cwd };
    delete env["OLDPWD"];
    const fold2 = opts.fold ?? (opts.win || process.platform === "darwin");
    const ctx = { cwd: input.cwd, home: opts.home, win: opts.win, fold: fold2, hostname: opts.hostname ?? hostname() };
    const dots = tool !== "Bash" && tool !== "Monitor" || /\b(?:pwsh|powershell)\b/i.test(typeof command === "string" ? command : "");
    const cwdRoot = findBuildRoot(input.cwd);
    const globs = globsFor(ctx, dots, [cwdRoot, findReviewsRoot(input.cwd)]);
    const onDisk = (p) => pathReadings(p, ctx).flatMap((r) => globs.has(r) ? globs.expand(r) ?? [] : [r]);
    const firstReading = (p) => unmappable(p) ? null : pathReadings(p, ctx)[0] ?? null;
    const shell = {
      env,
      win: opts.win,
      isFolder: (p) => !unmappable(p) && onDisk(p).some(isFolder),
      list: (p) => {
        const r = firstReading(p);
        return r === null ? null : listFiles2(r);
      },
      expand: (p) => {
        const r = firstReading(p);
        return r === null ? null : globs.expand(r);
      }
    };
    const writes = writesOf(tool, toolInput, shell);
    if (!writes.length && !answering) return "";
    let building = false;
    for (let r = cwdRoot; r && !building; ) {
      building = anyActive(r);
      const up = dirname12(r);
      r = up === r ? null : findBuildRoot(up);
    }
    const review = building ? reviewGuard({ writes, command: typeof command === "string" ? command : null, dots }, ctx) : "";
    if (review) return review;
    if (answering && (building || holdsBuild(input.cwd))) {
      return deny("Only the user answers gates, in the cockpit. Never post answers or read the page token yourself: tell the user the gate is waiting.");
    }
    const cache2 = /* @__PURE__ */ new Map();
    const protectedTargets = (root) => compileTargets([...DEFAULT_TARGETS, ...configTargets(readConfig(root).config.protect)], { root, home: opts.home, win: opts.win, fold: fold2 });
    const rawInput = rawInputOf(input.tool_input);
    const stateOf = (root) => {
      const key = normalizePath(root, { ...ctx, cwd: "/" });
      if (cache2.has(key)) return cache2.get(key) ?? null;
      let active;
      let permitted;
      try {
        active = activeBuilds(root);
        permitted = active.length ? openPermits(root, opts.now).map((p) => normalizePath(p.target, { ...ctx, cwd: root })) : [];
      } catch {
        let targets = compileTargets(DEFAULT_TARGETS, { root, home: opts.home, win: opts.win, fold: fold2 });
        try {
          targets = protectedTargets(root);
        } catch {
        }
        const state2 = { build: "an unreadable build", active: ["*"], targets, permitted: [], literals: fallbackTargets(root) };
        cache2.set(key, state2);
        return state2;
      }
      const state = active.length ? { build: active[0] ?? "this build", active, targets: protectedTargets(root), permitted, literals: [] } : null;
      cache2.set(key, state);
      return state;
    };
    const deciding = (start) => {
      for (let r = start; r; ) {
        if (stateOf(r)) return r;
        const up = dirname12(r);
        r = up === r ? null : findBuildRoot(up);
      }
      return null;
    };
    const queue = [...writes];
    for (let w = 0; w < queue.length; w++) {
      const { path: raw2, removes, expanded, fills } = queue[w] ?? { path: "", removes: false };
      const unlisted = unlistedFolder(raw2);
      if (unlisted !== null && !unlisted.includes(UNKNOWN)) {
        queue.push({ path: unlisted, removes: false, expanded: true, fills: true });
        continue;
      }
      if (raw2.includes(UNKNOWN)) {
        const root = deciding(cwdRoot);
        const state = root ? stateOf(root) : null;
        if (root && state) {
          if (unlisted !== null && fallbackTargets(root).some((f) => rawInput.includes(f))) return deny(`nexus can't tell which files ${raw2.split(UNKNOWN).join("\u2026")} are, and they could be protected files during build "${state.build}". Copy named files into a named folder.`);
          const tail = unknownTail(raw2, fold2);
          const builds = state.active.includes("*") ? listBuilds(root) : state.active;
          const pages = builds.flatMap((b) => {
            try {
              return openedPages(root, b).map((p) => p.page.replace(/\\/g, "/"));
            } catch {
              return [];
            }
          });
          const pageTargets = pages.map((page) => ({ kind: "build", pattern: page, full: page, re: /$^/, ancestors: [] }));
          if (matchTail(tail, state.targets) || matchTail(tail, pageTargets)) {
            return deny(`nexus can't tell which file ${raw2.split(UNKNOWN).join("\u2026")} is, and it could be a protected file during build "${state.build}". Name the path directly.`);
          }
        }
        if (!expanded) {
          const named = raw2.split(UNKNOWN).join(PLACEHOLDER);
          const emptied = raw2.split(/([\\/])/).map((s) => s.includes(UNKNOWN) && s !== UNKNOWN ? s.split(UNKNOWN).join("") : s.split(UNKNOWN).join(PLACEHOLDER)).join("");
          const segments = raw2.split(/[\\/]/);
          const head = segments.slice(0, -1);
          const answers = segments.at(-1) === UNKNOWN ? [...head, `${UNKNOWN}.answers.json`].join("/").split(UNKNOWN).join(PLACEHOLDER) : null;
          for (const path of /* @__PURE__ */ new Set([named, emptied, ...answers ? [answers] : []])) queue.push({ path, removes, expanded: true });
        }
        continue;
      }
      if (unmappable(raw2)) {
        if (building) return deny(`nexus can't tell which file ${raw2} is. Name the file by its drive path.`);
        continue;
      }
      for (const path of pathReadings(raw2, ctx)) {
        const globbed = !expanded && globs.has(path);
        const glob = removes && globbed ? globs.regex(path) : null;
        if (globbed) {
          const files = globs.expand(path);
          if (files === null) queue.push({ path: globs.head(path), removes: true, expanded: true });
          else queue.push(...files.map((f) => ({ path: f, removes, expanded: true })));
        }
        const takes = removes || fills === true;
        const doing = removes ? "Deleting or moving" : "Copying files nexus can't list into";
        if (takes) {
          for (const inner of buildRootsInside(path)) {
            let active;
            try {
              active = activeBuilds(inner);
            } catch {
              return deny(removes ? `Deleting or moving ${raw2} would remove a build folder nexus can't read (${inner}). Check it before deleting.` : `${doing} ${raw2} could change a build folder nexus can't read (${inner}). Copy named files instead.`);
            }
            if (active.length) return deny(removes ? `Deleting or moving ${raw2} would remove the active build "${active[0] ?? ""}". Finish the build first.` : `${doing} ${raw2} could change the active build "${active[0] ?? ""}". Copy named files instead.`);
          }
        }
        const fileRoot = findBuildRoot(posix2.dirname(path));
        const within = (r) => {
          const n = normalizePath(r, { ...ctx, cwd: "/" });
          return path === n || path.startsWith(n === "/" ? "/" : n + "/");
        };
        const roots = /* @__PURE__ */ new Map();
        for (const start of [fileRoot, cwdRoot]) {
          const r = start && (within(start) || start === cwdRoot && !fileRoot) ? deciding(start) : null;
          if (r) roots.set(normalizePath(r, { ...ctx, cwd: "/" }), r);
        }
        for (const r of roots.values()) {
          const state = stateOf(r);
          if (!state) continue;
          const hit = matchTarget(path, state.targets);
          if (hit) {
            if (hit.kind === "rules" && state.permitted.includes(path)) continue;
            return deny(reason(hit.kind, state.build, raw2));
          }
          const holder = takes ? matchAncestor(path, state.targets) : null;
          if (holder) {
            return deny(`${doing} ${raw2} would take protected files (${holder.pattern}) with it during build "${state.build}". ${removes ? "Remove" : "Copy"} only the files you mean to.`);
          }
          const concept = conceptRefusal(r, path, takes, ctx, state.active, glob);
          if (concept) return deny(concept);
          const slashed = path.toLowerCase() + "/";
          if (state.literals.some((literal) => slashed.includes(literal) || rawInput.includes(literal))) {
            return deny(`nexus can't read the build in this repo, so it refused a write that may touch a protected file (${raw2}).`);
          }
        }
        if (fileRoot && within(fileRoot)) {
          const answers = compileTargets(GATE_ANSWERS, { root: fileRoot, home: opts.home, win: opts.win, fold: fold2 });
          if (matchTarget(path, answers)) return deny(reason("answers", "", raw2));
          if (takes && matchAncestor(path, answers)) return deny(`${doing} ${raw2} would take the build's gate answers with it. ${reason("answers", "", raw2)}`);
        }
      }
    }
    return "";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const raw2 = rawInputOf(input.tool_input);
    if (typeof input.cwd === "string" && input.cwd && !holdsBuild(input.cwd)) return "";
    return fallbackTargets(input.cwd).some((f) => raw2.includes(f)) ? deny(`The nexus guard failed (${msg}), so it refused a write that may touch a protected file.`) : "";
  }
}

// core/reviews.ts
import { existsSync as existsSync30, mkdirSync as mkdirSync10, readdirSync as readdirSync27, writeFileSync as writeFileSync9 } from "node:fs";
import { join as join35, posix as posix3 } from "node:path";

// core/governance/env.ts
import { realpathSync as realpathSync3, statSync as statSync9 } from "node:fs";
import { homedir } from "node:os";
import { dirname as dirname13, join as join26, resolve as resolve8 } from "node:path";
function managedDirFor(platform) {
  if (platform === "win32") return "C:\\Program Files\\ClaudeCode";
  if (platform === "darwin") return "/Library/Application Support/ClaudeCode";
  return "/etc/claude-code";
}
function inventoryEnv(env = process.env, platform = process.platform, home = homedir()) {
  const config = env["CLAUDE_CONFIG_DIR"];
  const managed = env["NEXUS_INVENTORY_MANAGED"];
  const ceiling = env["NEXUS_INVENTORY_CEILING"];
  const project = env["CLAUDE_CODE_PROJECT_DIR_NAME"];
  const codex = env["CODEX_HOME"];
  return {
    home,
    configDir: config ? resolve8(config) : join26(home, ".claude"),
    managedDir: managed ? resolve8(managed) : managedDirFor(platform),
    ceiling: ceiling ? resolve8(ceiling) : null,
    platform,
    ...project ? { projectDirName: project } : {},
    ...codex ? { codexHome: resolve8(codex) } : {}
  };
}
function memoryKey(folder) {
  return folder.replace(/[^A-Za-z0-9]/g, "-");
}
function foldersAbove(root, ceiling, platform = process.platform) {
  const out = [];
  const stop = ceiling === null ? null : resolve8(ceiling);
  let dir = resolve8(root);
  for (; ; ) {
    const up = dirname13(dir);
    if (up === dir || stop !== null && samePath2(up, stop, platform)) break;
    out.push(up);
    dir = up;
  }
  return out;
}
var posixOf = (p) => p.replace(/\\/g, "/");
var samePath2 = (a, b, platform) => fold(a, platform) === fold(b, platform);
var below = (folder, file) => file.slice(folder.length).replace(/^[\\/]+/, "");
function displayPath(file, root, home, platform = process.platform) {
  const f = resolve8(file);
  if (isInside(resolve8(root), f, platform)) return posixOf(below(resolve8(root), f)) || ".";
  if (isInside(resolve8(home), f, platform)) return `~/${posixOf(below(resolve8(home), f))}`;
  return posixOf(f);
}
function linkProblem(path, from) {
  const r = from === null ? pathRefusal(path, null) : linkRefusal(from, path);
  return r === null ? null : { problem: refusalText(r) };
}
function fileFacts(file, within, guard = within) {
  try {
    if (guard !== false) {
      const refused = linkProblem(file, guard);
      if (refused !== null) return refused;
    }
    const s = statSync9(file, { throwIfNoEntry: false });
    if (!s?.isFile()) return null;
    if (within !== null) {
      const real = realpathSync3(file);
      const base = realpathSync3(within);
      if (!isInside(base, real)) return { problem: "a link leads out of its folder; not read" };
    }
    return { size: s.size, changed: s.mtime.toISOString() };
  } catch (err) {
    return factsError(err);
  }
}
function factsError(err) {
  const code = typeof err === "object" && err !== null && "code" in err ? String(err.code) : "unknown";
  return code === "ENOENT" || code === "ENOTDIR" ? null : readProblem(err);
}
function readProblem(err) {
  const code = typeof err === "object" && err !== null && "code" in err ? String(err.code) : "unknown";
  return { problem: `can't be read: ${code}` };
}
function attempt(location, problems, read2) {
  try {
    return read2();
  } catch (err) {
    problems.push({ location, message: readProblem(err).problem });
    return null;
  }
}

// core/governance/inventory.ts
import { readdirSync as readdirSync26, readFileSync as readFileSync17, statSync as statSync13 } from "node:fs";
import { join as join34, resolve as resolve11 } from "node:path";

// core/governance/agents-md.ts
import { existsSync as existsSync27, readdirSync as readdirSync21 } from "node:fs";
import { basename as basename4, join as join29 } from "node:path";

// core/governance/globs.ts
function splitGlobs(globs) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < globs.length; i++) {
    const c = globs[i];
    if (c === "{") depth += 1;
    else if (c === "}" && depth > 0) depth -= 1;
    else if (c === "," && depth === 0) {
      out.push(globs.slice(start, i));
      start = i + 1;
    }
  }
  out.push(globs.slice(start));
  return out.map((g) => g.trim()).filter((g) => g !== "");
}

// core/governance/instructions.ts
import { basename as basename3, dirname as dirname14, isAbsolute as isAbsolute4, join as join28, resolve as resolve9 } from "node:path";

// core/governance/settings.ts
import { join as join27 } from "node:path";
var INSTRUCTION_FILES = ["claude-md-or-agents-md", "claude-md-and-agents-md", "claude-md", "managed-only"];
var DEFAULT_INSTRUCTION_FILES = "claude-md-or-agents-md";
var PLUGIN_IDS = ["cc-plugin-agents-md@builtin", "agents-md@builtin"];
var notLoaded = (value) => `not loaded: the project-instructions setting is ${value}`;
function readSettingsObject(file, base) {
  if (linkProblem(file, base) !== null) return null;
  try {
    const v = JSON.parse(cachedText(file));
    return v !== null && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
var objectAt = (v) => v !== null && typeof v === "object" && !Array.isArray(v) ? v : null;
var own2 = (o, key) => o !== null && Object.hasOwn(o, key) ? o[key] : void 0;
function instructionFilesSetting(env) {
  const files = [
    [join27(env.managedDir, "managed-settings.json"), env.managedDir],
    [join27(env.configDir, "settings.json"), env.configDir]
  ];
  for (const [file, base] of files) {
    const configs = objectAt(own2(readSettingsObject(file, base), "pluginConfigs"));
    for (const id of PLUGIN_IDS) {
      const v = own2(objectAt(own2(objectAt(own2(configs, id)), "options")), "instructionFiles");
      if (typeof v === "string" && INSTRUCTION_FILES.includes(v)) return { value: v, from: file };
    }
  }
  return { value: DEFAULT_INSTRUCTION_FILES, from: null };
}

// core/governance/instructions.ts
var AGENTS_NOTE = "Claude Code doesn't load it here: this repo or a folder above has a CLAUDE.md";
var CLAUDE_FILES = ["CLAUDE.md", "CLAUDE.local.md", join28(".claude", "CLAUDE.md")];
var MAX_HOPS = 4;
var lf2 = (text) => text.replace(/\r\n?/g, "\n");
function withoutFences(text) {
  const out = [];
  let open = null;
  for (const line3 of text.split("\n")) {
    if (open !== null) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line3)?.[1];
      if (close !== void 0 && close[0] === open[0] && close.length >= open.length) open = null;
      continue;
    }
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line3);
    if (m?.[1] !== void 0 && !(m[1][0] === "`" && (m[2] ?? "").includes("`"))) open = m[1];
    else out.push(line3);
  }
  return out.join("\n");
}
function titleOf(text, file) {
  const body = withoutFences(lf2(text).replace(/^---\n[\s\S]*?\n---\n/, ""));
  return /^#[ \t]+(.+?)[ \t]*#*[ \t]*$/m.exec(body)?.[1] ?? basename3(file);
}
function importsOf(text) {
  const plain = withoutFences(lf2(text)).replace(/`[^`\n]*`/g, "");
  return [...plain.matchAll(/(?:^|\s)@((?:~\/|\.{1,2}\/|\/)?[^\s@`]+?)(?=[\s.,;:!?)]*(?:\s|$))/g)].map((m) => m[1] ?? "").filter((p) => p !== "");
}
function readText(file) {
  try {
    return cachedText(file);
  } catch {
    return "";
  }
}
function instructionItems(root, env, problems, setting = DEFAULT_INSTRUCTION_FILES) {
  const found = [];
  const seen = /* @__PURE__ */ new Map();
  const texts = /* @__PURE__ */ new Map();
  const agents = /* @__PURE__ */ new Set();
  const add2 = (file, within, extra = {}, guard = within) => {
    const key = resolve9(file);
    const folded = fold(key, env.platform);
    const existing = seen.get(folded);
    if (existing !== void 0) {
      if (extra.source === void 0 || !agents.has(existing) || existing.source !== void 0) return false;
      existing.source = extra.source;
      if (extra.conditional === void 0) delete existing.conditional;
      else existing.conditional = extra.conditional;
      return true;
    }
    const facts = fileFacts(file, within, guard);
    if (facts === null) return false;
    if ("problem" in facts) {
      problems.push({ location: file, message: facts.problem });
      return false;
    }
    const text = readText(file);
    texts.set(folded, text);
    const item = { kind: "instructions", title: titleOf(text, file), file: key, scope: "always", ...extra };
    seen.set(folded, item);
    found.push(item);
    return true;
  };
  const off = setting === "managed-only" ? notLoaded(setting) : null;
  const folders = [root, ...foldersAbove(root, env.ceiling, env.platform)];
  for (const dir of folders) for (const name of CLAUDE_FILES) add2(join28(dir, name), dir, off ? { conditional: off } : {});
  const inFolders = found.length;
  add2(join28(env.configDir, "CLAUDE.md"), env.configDir, off ? { conditional: off } : {});
  add2(join28(env.managedDir, "CLAUDE.md"), env.managedDir);
  const claudeFiles = [...found];
  const agentsNote = setting === "claude-md" || setting === "managed-only" ? notLoaded(setting) : setting === "claude-md-and-agents-md" ? null : inFolders > 0 ? AGENTS_NOTE : null;
  for (const dir of folders) {
    const before = found.length;
    add2(join28(dir, "AGENTS.md"), dir, agentsNote ? { conditional: agentsNote } : {});
    const item = found[before];
    if (found.length > before && item !== void 0) agents.add(item);
  }
  const walk = (starts) => {
    let frontier = starts;
    for (let hop = 1; hop <= MAX_HOPS && frontier.length > 0; hop++) {
      const next = [];
      for (const from of frontier) {
        for (const p of importsOf(texts.get(fold(from, env.platform)) ?? "")) {
          const [target, guard] = p.startsWith("~/") ? [join28(env.home, p.slice(2)), env.home] : isAbsolute4(p) ? [p, null] : [resolve9(dirname14(from), p), dirname14(from)];
          const importer = seen.get(fold(from, env.platform));
          const inherited = off !== null && importer?.conditional === off ? { conditional: off } : {};
          if (add2(target, null, { source: from, ...inherited }, guard)) next.push(resolve9(target));
        }
      }
      frontier = next;
    }
  };
  const managedKey = fold(resolve9(join28(env.managedDir, "CLAUDE.md")), env.platform);
  const managed = off !== null ? claudeFiles.filter((f) => fold(f.file, env.platform) === managedKey) : [];
  walk(managed.map((f) => f.file));
  walk(claudeFiles.filter((f) => !managed.includes(f)).map((f) => f.file));
  return found;
}

// core/governance/agents-md.ts
var AGENTS_MD_NOTES = {
  codex: (folder) => `loads when Codex starts in ${folder}/ or below`,
  antigravity: (folder) => `loads when Antigravity starts in ${folder}/ or below`,
  noTrigger: "Antigravity drops a rule without a trigger it knows"
};
function agentRuleItems(root, found, problems) {
  const dir = join29(root, AGENT_RULES_DIR);
  const refused = linkProblem(dir, root);
  if (refused !== null) {
    problems.push({ location: dir, message: refused.problem });
    return;
  }
  if (!existsSync27(dir)) return;
  const entries = attempt(dir, problems, () => readdirSync21(dir, { withFileTypes: true }));
  for (const e of [...entries ?? []].sort((a, b) => a.name.localeCompare(b.name))) {
    if (!e.name.toLowerCase().endsWith(".md") || e.isDirectory()) continue;
    const file = join29(dir, e.name);
    const facts = fileFacts(file, dir, root);
    if (facts === null) continue;
    if ("problem" in facts) {
      problems.push({ location: file, message: facts.problem });
      continue;
    }
    const text = attempt(file, problems, () => cachedText(file));
    if (text === null) continue;
    const data = readFrontmatter(text).data;
    const trigger = data?.["trigger"];
    const globs = data?.["globs"] ?? data?.["glob"];
    const paths = trigger === "glob" && typeof globs === "string" ? splitGlobs(globs) : [];
    const marker = e.name.startsWith(AGENT_RULES_PREFIX) ? readMarker(text) : null;
    const scope = trigger === "always_on" ? "always" : paths.length ? "path-scoped" : "on-demand";
    const known = ["always_on", "glob", "model_decision", "manual"].includes(String(trigger));
    found.push({
      kind: marker ? "generated" : "rule-file",
      title: titleOf(text, file),
      file,
      scope,
      ...paths.length ? { paths } : {},
      ...marker ? { source: marker.source } : {},
      ...known ? {} : { conditional: AGENTS_MD_NOTES.noTrigger }
    });
  }
}
function add(file, within, scope, found, problems, extra = {}) {
  const facts = fileFacts(file, within);
  if (facts === null) return false;
  if ("problem" in facts) {
    problems.push({ location: file, message: facts.problem });
    return false;
  }
  const text = attempt(file, problems, () => cachedText(file));
  if (text === null) return false;
  found.push({ kind: "instructions", title: titleOf(text, file), file, scope, ...extra });
  return true;
}
function agentsMdItems(root, env, harness, problems, subfolders = []) {
  const found = [];
  if (harness === "codex") {
    const home = env.codexHome ?? join29(env.home, ".codex");
    if (!add(join29(home, "AGENTS.override.md"), home, "always", found, problems)) add(join29(home, "AGENTS.md"), home, "always", found, problems);
  } else {
    const gemini = join29(env.home, ".gemini");
    add(join29(gemini, "AGENTS.md"), gemini, "always", found, problems);
  }
  add(join29(root, "AGENTS.md"), root, "always", found, problems);
  if (harness === "antigravity") agentRuleItems(root, found, problems);
  for (const f of subfolders) {
    if (f.kind !== "instructions" || basename4(f.file) !== "AGENTS.md" || f.folder === void 0) continue;
    const folder = f.folder.slice(root.length).replace(/^[\\/]+/, "").replace(/\\/g, "/");
    found.push({ ...f, conditional: harness === "codex" ? AGENTS_MD_NOTES.codex(folder) : AGENTS_MD_NOTES.antigravity(folder) });
  }
  return found;
}

// core/governance/memory.ts
import { existsSync as existsSync28, readdirSync as readdirSync22, statSync as statSync10 } from "node:fs";
import { basename as basename5, dirname as dirname15, isAbsolute as isAbsolute5, join as join30, resolve as resolve10 } from "node:path";
function relocated(root, env) {
  const scopes = [
    [join30(env.managedDir, "managed-settings.json"), env.managedDir],
    [join30(root, ".claude", "settings.local.json"), root],
    [join30(root, ".claude", "settings.json"), root],
    [join30(env.configDir, "settings.json"), env.configDir]
  ];
  for (const [file, base] of scopes) {
    const v = readSettingsObject(file, base)?.["autoMemoryDirectory"];
    if (typeof v !== "string" || v.trim() === "") continue;
    if (v.startsWith("~/")) return join30(env.home, v.slice(2));
    if (isAbsolute5(v)) return resolve10(v);
  }
  return null;
}
function collect2(dir, base, extra, found, problems) {
  const refused = linkProblem(dir, base);
  if (refused !== null) {
    problems.push({ location: dir, message: refused.problem });
    return;
  }
  if (!existsSync28(dir)) return;
  const entries = attempt(dir, problems, () => readdirSync22(dir, { withFileTypes: true }));
  if (entries === null) return;
  const files = entries.filter((e) => !e.isDirectory() && e.name.toLowerCase().endsWith(".md")).map((e) => e.name);
  files.sort((a, b) => a === "MEMORY.md" ? -1 : b === "MEMORY.md" ? 1 : a.localeCompare(b));
  for (const name of files) {
    const file = join30(dir, name);
    const facts = fileFacts(file, dir);
    if (facts === null) continue;
    if ("problem" in facts) {
      problems.push({ location: file, message: facts.problem });
      continue;
    }
    const text = attempt(file, problems, () => cachedText(file));
    if (text === null) continue;
    const named = readFrontmatter(text).data?.["name"];
    const index = name === "MEMORY.md";
    found.push({
      kind: "memory",
      title: index ? "MEMORY.md" : typeof named === "string" && named.trim() !== "" ? named.trim() : titleOf(text, file),
      file,
      scope: index ? "always" : "on-demand",
      ...extra
    });
  }
}
function gitText(file, base) {
  if (linkProblem(file, base) !== null) return null;
  try {
    return cachedText(file);
  } catch {
    return null;
  }
}
function memoryProject(root, env) {
  for (const dir of [resolve10(root), ...foldersAbove(root, env.ceiling, env.platform)]) {
    const dotGit = join30(dir, ".git");
    if (linkProblem(dotGit, dir) !== null) return resolve10(root);
    let isFile2;
    try {
      const st = statSync10(dotGit, { throwIfNoEntry: false });
      if (st === void 0) continue;
      if (st.isDirectory()) return dir;
      isFile2 = st.isFile();
    } catch {
      continue;
    }
    if (!isFile2) continue;
    const named = /^gitdir:[ \t]*(.+?)[ \t]*$/m.exec(gitText(dotGit, dir) ?? "")?.[1];
    if (named === void 0) return dir;
    const gitdir = resolve10(dir, named);
    const common = gitText(join30(gitdir, "commondir"), isAbsolute5(named) ? null : dir)?.trim();
    if (!common) return dir;
    const shared = resolve10(gitdir, common);
    return basename5(shared).toLowerCase() === ".git" ? dirname15(shared) : dir;
  }
  return resolve10(root);
}
function memoryItems(root, env, problems) {
  const found = [];
  const moved = relocated(root, env);
  if (moved !== null) collect2(moved, null, {}, found, problems);
  else collect2(join30(env.configDir, "projects", env.projectDirName ?? memoryKey(memoryProject(root, env)), "memory"), env.configDir, {}, found, problems);
  for (const dir of foldersAbove(root, env.ceiling, env.platform)) collect2(join30(env.configDir, "projects", memoryKey(dir), "memory"), env.configDir, { launchedFrom: dir }, found, problems);
  return found;
}

// core/governance/rule-files.ts
import { existsSync as existsSync29, readdirSync as readdirSync23, realpathSync as realpathSync4, statSync as statSync11 } from "node:fs";
import { join as join31, sep as sep6 } from "node:path";
function pathsOf(data) {
  const p = data?.["paths"];
  if (Array.isArray(p)) return p.filter((v) => typeof v === "string" && v.trim() !== "").map((v) => v.trim());
  if (typeof p === "string") return p.split(",").map((v) => v.trim()).filter((v) => v !== "");
  return [];
}
function mdFiles(dir, within, problems, list2 = readdirSync23, ancestors = /* @__PURE__ */ new Set(), guard = within) {
  const refused = linkProblem(dir, guard);
  if (refused !== null) {
    problems.push({ location: dir, message: refused.problem });
    return [];
  }
  if (!existsSync29(dir)) return [];
  const real = attempt(dir, problems, () => realpathSync4(dir));
  if (real === null || ancestors.has(fold(real))) return [];
  ancestors.add(fold(real));
  const entries = attempt(dir, problems, () => list2(dir, { withFileTypes: true }));
  if (entries === null) {
    ancestors.delete(fold(real));
    return [];
  }
  const out = [];
  for (const e of [...entries].sort((a, b) => a.name.localeCompare(b.name))) {
    const p = join31(dir, e.name);
    let isDir3 = e.isDirectory();
    if (e.isSymbolicLink()) {
      const refusedLink = linkProblem(p, dir);
      if (refusedLink !== null) {
        problems.push({ location: p, message: refusedLink.problem });
        continue;
      }
      const target = attempt(p, problems, () => {
        const r = realpathSync4(p);
        return statSync11(r).isDirectory() ? r : null;
      });
      if (target !== null) {
        const base = attempt(within, problems, () => realpathSync4(within));
        if (base === null) continue;
        if (!isInside(base, target)) {
          problems.push({ location: p, message: "a link leads out of its folder; not read" });
          continue;
        }
        if (ancestors.has(fold(target))) {
          problems.push({ location: p, message: "a link loops back into its own folder; not followed" });
          continue;
        }
        isDir3 = true;
      }
    }
    if (isDir3) out.push(...mdFiles(p, within, problems, list2, ancestors, dir));
    else if (e.name.toLowerCase().endsWith(".md")) out.push(p);
  }
  ancestors.delete(fold(real));
  return out;
}
function collect3(rulesDir, base, extra, found, problems) {
  const nexusDir = fold(join31(rulesDir, "nexus")) + sep6;
  for (const file of mdFiles(rulesDir, rulesDir, problems, readdirSync23, /* @__PURE__ */ new Set(), base)) {
    const facts = fileFacts(file, rulesDir);
    if (facts === null) continue;
    if ("problem" in facts) {
      problems.push({ location: file, message: facts.problem });
      continue;
    }
    const text = attempt(file, problems, () => cachedText(file));
    if (text === null) continue;
    const paths = pathsOf(readFrontmatter(text).data);
    const scope = paths.length > 0 ? "path-scoped" : "always";
    const marker = fold(file).startsWith(nexusDir) ? readMarker(text) : null;
    found.push({
      kind: marker ? "generated" : "rule-file",
      title: titleOf(text, file),
      file,
      scope,
      ...paths.length > 0 ? { paths } : {},
      ...marker ? { source: marker.source } : {},
      ...extra
    });
  }
}
function ruleFileItems(root, env, problems) {
  const found = [];
  collect3(join31(root, ".claude", "rules"), root, {}, found, problems);
  collect3(join31(env.configDir, "rules"), env.configDir, {}, found, problems);
  for (const dir of foldersAbove(root, env.ceiling, env.platform)) collect3(join31(dir, ".claude", "rules"), dir, { launchedFrom: dir }, found, problems);
  return found;
}

// core/governance/subfolders.ts
import { readdirSync as readdirSync24, realpathSync as realpathSync5, statSync as statSync12 } from "node:fs";
import { join as join32, relative as relative6, sep as sep7 } from "node:path";
var SUBFOLDER_LIMIT = 2e4;
var SKIP_NAMES = /* @__PURE__ */ new Set([".git", "node_modules", ".build", ".claude"]);
var SKIP_PATHS = /* @__PURE__ */ new Set(["docs/governance/archive", "docs/superpowers/archive"]);
var DOT_CLAUDE = join32(".claude", "CLAUDE.md");
var CLAUDE_FILES2 = ["CLAUDE.md", "CLAUDE.local.md", DOT_CLAUDE];
var LEADS_OUT = "a link leads out of the repo; not walked";
var SUBFOLDER_NOTES = {
  claude: (folder) => `loads when Claude Code reads, writes or edits a file in ${folder}/`,
  rules: (folder) => `loads on demand when Claude Code works in ${folder}/ (Claude Code's docs don't name the trigger)`,
  scoped: "loads when Claude Code reads a matching file",
  dotClaude: "Claude Code's docs don't say whether this loads",
  agentsShadowed: (folder) => `Claude Code doesn't load it: ${folder}/ has a CLAUDE.md`,
  agentsBoth: (folder) => `loads when Claude Code works in ${folder}/`
};
var NOT_SKIPPED = "so nothing below the repo is skipped for being ignored";
var LIST_BUFFER = 64 * 1024 * 1024;
function ignoredPaths(root, gitEnv, problems) {
  const inside = gitTry(root, ["rev-parse", "--is-inside-work-tree"], { env: { LC_ALL: "C", ...gitEnv } });
  if (!inside.ok) {
    if (!/not a git repository/i.test(inside.err)) {
      problems.push({ location: root, message: `git couldn't say whether this is a repository (${inside.err.split("\n")[0] ?? ""}), ${NOT_SKIPPED}` });
    }
    return /* @__PURE__ */ new Set();
  }
  if (inside.out !== "true") return /* @__PURE__ */ new Set();
  const listed = gitTry(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"], { ...gitEnv ? { env: gitEnv } : {}, raw: true, maxBuffer: LIST_BUFFER });
  if (!listed.ok) {
    problems.push({ location: root, message: `git couldn't list what it ignores (${listed.err.split("\n")[0] ?? ""}), ${NOT_SKIPPED}` });
    return /* @__PURE__ */ new Set();
  }
  return new Set(listed.out.split("\0").filter((p) => p !== ""));
}
function subfolderItems(root, env, problems, opts = {}) {
  const limit = opts.limit ?? SUBFOLDER_LIMIT;
  const setting = opts.setting ?? DEFAULT_INSTRUCTION_FILES;
  const found = [];
  const base = attempt(root, problems, () => realpathSync5(root));
  if (base === null) return found;
  const ignored = ignoredPaths(root, opts.gitEnv, problems);
  const list2 = opts.list ?? readdirSync24;
  const relOf = (p) => relative6(root, p).split(sep7).join("/");
  const isIgnored = (r, folder = false) => {
    if (ignored.size === 0) return false;
    if (ignored.has(folder ? `${r}/` : r)) return true;
    for (let i = r.indexOf("/"); i !== -1; i = r.indexOf("/", i + 1)) if (ignored.has(r.slice(0, i + 1))) return true;
    return false;
  };
  const walkedReal = /* @__PURE__ */ new Set([fold(base, env.platform)]);
  const onDisk = (file, folder) => {
    const facts = fileFacts(file, folder);
    return facts !== null && !("problem" in facts);
  };
  const addFile = (file, folder, conditional) => {
    const facts = fileFacts(file, folder);
    if (facts === null) return;
    if ("problem" in facts) {
      problems.push({ location: file, message: facts.problem });
      return;
    }
    const text = attempt(file, problems, () => cachedText(file));
    if (text === null) return;
    found.push({ kind: "instructions", title: titleOf(text, file), file, scope: "on-demand", folder, conditional });
  };
  const collect4 = (dir, names) => {
    const r = relOf(dir);
    const dotClaude = names.has(".claude");
    const listed = (name) => name === DOT_CLAUDE ? dotClaude : names.has(name.toLowerCase());
    for (const name of CLAUDE_FILES2) {
      const file = join32(dir, name);
      if (!listed(name) || name !== "CLAUDE.local.md" && isIgnored(relOf(file))) continue;
      addFile(file, dir, name === DOT_CLAUDE ? SUBFOLDER_NOTES.dotClaude : SUBFOLDER_NOTES.claude(r));
    }
    const agents = join32(dir, "AGENTS.md");
    if (names.has("agents.md") && !isIgnored(relOf(agents))) {
      const shadowed = () => CLAUDE_FILES2.some((n) => listed(n) && onDisk(join32(dir, n), dir));
      const note = setting === "claude-md" || setting === "managed-only" ? notLoaded(setting) : setting === "claude-md-and-agents-md" ? SUBFOLDER_NOTES.agentsBoth(r) : shadowed() ? SUBFOLDER_NOTES.agentsShadowed(r) : SUBFOLDER_NOTES.claude(r);
      addFile(agents, dir, note);
    }
    const rulesDir = join32(dir, ".claude", "rules");
    if (!dotClaude || isIgnored(relOf(rulesDir), true)) return;
    if (linkProblem(rulesDir, dir) === null) {
      let real = null;
      try {
        real = realpathSync5(rulesDir);
      } catch {
        real = null;
      }
      if (real !== null && !isInside(base, real, env.platform)) {
        problems.push({ location: rulesDir, message: LEADS_OUT });
        return;
      }
    }
    for (const file of mdFiles(rulesDir, rulesDir, problems, list2, /* @__PURE__ */ new Set(), dir)) {
      if (isIgnored(relOf(file))) continue;
      const facts = fileFacts(file, rulesDir);
      if (facts === null) continue;
      if ("problem" in facts) {
        problems.push({ location: file, message: facts.problem });
        continue;
      }
      const text = attempt(file, problems, () => cachedText(file));
      if (text === null) continue;
      const paths = pathsOf(readFrontmatter(text).data);
      found.push({
        kind: "rule-file",
        title: titleOf(text, file),
        file,
        scope: paths.length > 0 ? "path-scoped" : "on-demand",
        folder: dir,
        conditional: paths.length > 0 ? SUBFOLDER_NOTES.scoped : SUBFOLDER_NOTES.rules(r),
        ...paths.length > 0 ? { paths } : {}
      });
    }
  };
  const children = (dir, entries) => {
    const out = [];
    for (const e of [...entries].sort((a, b) => a.name.localeCompare(b.name))) {
      if (SKIP_NAMES.has(e.name)) continue;
      const p = join32(dir.path, e.name);
      const r = relOf(p);
      if (SKIP_PATHS.has(r) || isIgnored(r, true)) continue;
      let real;
      if (e.isSymbolicLink()) {
        const refused = linkProblem(p, dir.path);
        if (refused !== null) {
          problems.push({ location: p, message: refused.problem });
          continue;
        }
        try {
          real = realpathSync5(p);
          if (!statSync12(real).isDirectory()) continue;
        } catch (err) {
          const failed = factsError(err);
          if (failed !== null) problems.push({ location: p, message: failed.problem });
          continue;
        }
        if (!isInside(base, real, env.platform)) {
          problems.push({ location: p, message: LEADS_OUT });
          continue;
        }
        const realRel = relative6(base, real).split(sep7).join("/");
        if (realRel.split("/").some((s) => SKIP_NAMES.has(s)) || [...SKIP_PATHS].some((s) => realRel === s || realRel.startsWith(`${s}/`)) || isIgnored(realRel, true)) continue;
      } else if (e.isDirectory()) {
        real = join32(dir.real, e.name);
      } else continue;
      if (walkedReal.has(fold(real, env.platform))) continue;
      walkedReal.add(fold(real, env.platform));
      out.push({ path: p, real });
    }
    return out;
  };
  const queue = [{ path: root, real: base }];
  let walked = 0;
  for (let i = 0; i < queue.length; i++) {
    const dir = queue[i];
    if (dir === void 0) break;
    if (i > 0) {
      if (walked >= limit) {
        problems.push({ location: root, message: `the walk below the repo stopped at ${limit} folders; instruction files deeper than that aren't listed` });
        break;
      }
      walked++;
    }
    const entries = attempt(dir.path, problems, () => list2(dir.path, { withFileTypes: true }));
    if (entries === null) continue;
    if (i > 0) collect4(dir.path, new Set(entries.map((e) => e.name.toLowerCase())));
    queue.push(...children(dir, entries));
  }
  return found;
}
function walkSubfolders(root, env, opts = {}) {
  const problems = [];
  try {
    return { found: subfolderItems(root, env, problems, { setting: instructionFilesSetting(env).value, ...opts }), problems };
  } catch (err) {
    return { found: [], problems: [...problems, { location: root, message: `the walk below the repo failed: ${err.message}` }] };
  }
}

// core/governance/types.ts
var SCOPE_ORDER = ["always", "path-scoped", "on-demand", "build"];
var SCOPE_TITLES = { always: "Always loaded", "path-scoped": "Path-scoped", "on-demand": "On demand", build: "This build" };

// core/governance/vault.ts
import { readdirSync as readdirSync25 } from "node:fs";
import { join as join33 } from "node:path";
var KINDS2 = [
  { folder: "decisions", kind: "decision", statuses: ["accepted"] },
  { folder: "rules", kind: "rule", statuses: ["active"] },
  { folder: "issues", kind: "issue", statuses: ["open", "deferred"] }
];
function vaultItems(root, problems = [], read2 = cachedRead) {
  const docs = join33(root, "docs");
  const refused = linkProblem(join33(docs, META, "classes"), root);
  if (refused !== null) {
    problems.push({ location: docs, message: refused.problem });
    return { vault: false, found: [] };
  }
  if (!isVault(docs)) return { vault: false, found: [] };
  const found = [];
  for (const k of KINDS2) {
    const folder = join33(docs, "governance", k.folder);
    for (const file of mdFiles(folder, folder, problems, readdirSync25, /* @__PURE__ */ new Set(), root)) {
      const facts = fileFacts(file, folder);
      if (facts !== null && "problem" in facts) {
        problems.push({ location: file, message: facts.problem });
        continue;
      }
      const text = attempt(file, problems, () => read2(file, "utf8"));
      if (text === null) continue;
      const fm = readFrontmatter(text).data;
      const status = fm?.["status"];
      if (typeof status !== "string" || !k.statuses.includes(status)) continue;
      const paths = k.kind === "rule" && fm?.["tier"] === "scoped" ? pathsOf(fm) : [];
      const scope = k.kind !== "rule" ? "on-demand" : paths.length > 0 ? "path-scoped" : "always";
      found.push({ kind: k.kind, title: titleOf(text, file), file, scope, ...paths.length > 0 ? { paths } : {} });
    }
  }
  return { vault: true, found };
}

// core/governance/inventory.ts
var KIND_ORDER = ["rule", "generated", "decision", "issue", "instructions", "rule-file", "memory", "guardrail"];
var RECORD = {
  decision: "recorded",
  rule: "recorded",
  issue: "recorded",
  generated: "generated",
  instructions: "outside",
  "rule-file": "outside",
  memory: "outside",
  guardrail: "build"
};
function guardrailItems(root, problems = []) {
  const out = [];
  for (const build of activeBuilds(root)) {
    const file = buildPath(root, build, "logs", "guardrails.json");
    const snapshot = attempt(file, problems, () => readSnapshot(root, build));
    if (snapshot === null) continue;
    for (const p of snapshot.problems) if (p.file === "logs/guardrails.json") problems.push({ location: file, message: p.message });
    for (const g of snapshot.guardrails) {
      if (g.state !== "accepted") continue;
      out.push({ kind: "guardrail", title: g.entry.name, file, scope: "build", anchor: g.entry.name, text: g.entry.text, time: g.decided ?? g.entry.time });
    }
  }
  return out;
}
function toItem(f, root, env, problems) {
  const location = displayPath(f.file, root, env.home, env.platform) + (f.anchor ? `#${f.anchor}` : "");
  let size;
  let changed;
  if (f.text !== void 0) {
    size = Buffer.byteLength(f.text);
    changed = f.time ?? "";
  } else {
    const facts = fileFacts(f.file, null, false);
    if (facts === null) return null;
    if ("problem" in facts) {
      problems.push({ location: f.file, message: facts.problem });
      return null;
    }
    size = facts.size;
    changed = facts.changed;
  }
  return {
    id: sha256(`${f.kind}\0${location}`).slice(0, 12),
    kind: f.kind,
    title: f.title,
    location,
    scope: f.scope,
    ...f.paths ? { paths: f.paths } : {},
    ...f.launchedFrom ? { launchedFrom: displayPath(f.launchedFrom, root, env.home, env.platform) } : {},
    ...f.folder ? { folder: displayPath(f.folder, root, env.home, env.platform) } : {},
    ...f.conditional ? { conditional: f.conditional } : {},
    record: RECORD[f.kind],
    ...f.source ? { source: f.kind === "generated" ? f.source : displayPath(f.source, root, env.home, env.platform) } : {},
    size,
    changed
  };
}
function collectItems(root, env, guardrails, opts = {}) {
  const harness = opts.harness ?? currentHarness();
  const problems = [...opts.subfolderProblems ?? []];
  const setting = harness === "claude-code" ? instructionFilesSetting(env) : null;
  const v = vaultItems(root, problems);
  const own4 = harness === "claude-code" ? [...ruleFileItems(root, env, problems), ...instructionItems(root, env, problems, setting?.value), ...memoryItems(root, env, problems), ...opts.subfolders ?? []] : agentsMdItems(root, env, harness, problems, opts.subfolders);
  const found = [...v.found, ...own4, ...guardrails ? guardrailItems(root, problems) : []];
  const seen = /* @__PURE__ */ new Set();
  const items = [];
  for (const f of found) {
    const key = fold(resolve11(f.file), env.platform) + (f.anchor ? `#${f.anchor}` : "");
    if (seen.has(key)) continue;
    seen.add(key);
    const item = toItem(f, root, env, problems);
    if (item) items.push(item);
  }
  items.sort((a, b) => SCOPE_ORDER.indexOf(a.scope) - SCOPE_ORDER.indexOf(b.scope) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.location.localeCompare(b.location));
  return {
    vault: v.vault,
    items,
    problems: problems.map((p) => ({ location: displayPath(p.location, root, env.home, env.platform), message: p.message })),
    harness,
    setting: setting === null ? null : { value: setting.value, from: setting.from === null ? null : displayPath(setting.from, root, env.home, env.platform) }
  };
}
function governanceInventory(root, env, opts = {}) {
  return { root, ...collectItems(root, env, true, opts) };
}
function fullInventory(root, env, opts = {}) {
  const w = walkSubfolders(root, env, opts);
  return governanceInventory(root, env, { subfolders: w.found, subfolderProblems: w.problems, ...opts.harness ? { harness: opts.harness } : {} });
}
function buildStats(root) {
  const dir = join34(root, BUILD_DIR);
  if (linkRefusal(root, dir) !== null) return "-";
  const stat = (p) => {
    if (linkRefusal(root, p) !== null) return "-";
    try {
      const s = statSync13(p);
      return `${s.size}-${s.mtimeMs}`;
    } catch {
      return "-";
    }
  };
  const names = (d, real) => {
    if (linkRefusal(root, d) !== null) return [];
    try {
      return readdirSync26(d, { withFileTypes: true }).filter(real).map((e) => e.name).sort();
    } catch {
      return [];
    }
  };
  return names(dir, (e) => e.isDirectory()).map((b) => `${b}|${stat(join34(dir, b, "build.json"))}|${stat(join34(dir, b, "logs", "guardrails.json"))}|${names(join34(dir, b, "gates"), (e) => e.isFile()).map((g) => `${g}:${stat(join34(dir, b, "gates", g))}`).join(",")}`).join("\n");
}
function inventorySignature(root, env, harness) {
  const { items, problems, setting: s } = collectItems(root, env, false, harness ? { harness } : {});
  return [...items.map((i) => `${i.location}|${i.size}|${i.changed}`), ...problems.map((p) => `!${p.location}|${p.message}`), `setting|${s?.value ?? ""}|${s?.from ?? ""}`, "--", buildStats(root)].join("\n");
}
function readInventoryItem(root, env, id, opts = {}) {
  const item = governanceInventory(root, env, opts).items.find((i) => i.id === id);
  if (!item) throw new NexusError("No standing instruction with that id", 404);
  if (item.kind === "guardrail") {
    const at = item.location.indexOf("#");
    const location = item.location.slice(0, at);
    const name = item.location.slice(at + 1);
    const g = guardrailItems(root).find((f) => f.anchor === name && displayPath(f.file, root, env.home, env.platform) === location);
    if (!g?.text) throw new NexusError("No standing instruction with that id", 404);
    return { item, text: g.text };
  }
  const file = item.location.startsWith("~/") ? resolve11(env.home, item.location.slice(2)) : resolve11(root, item.location);
  try {
    return { item, text: readFileSync17(file, "utf8") };
  } catch {
    throw new NexusError(`${item.location} can't be read`, 404);
  }
}

// core/reviews.ts
var NOT_REVIEWABLE = {
  generated: "a generated rule file changes through its source note in docs/governance/rules/",
  guardrail: "a guardrail changes at a guardrails gate in its build"
};
var MEMORY_INDEX = "MEMORY.md";
var RESERVED = REVIEW_INDEX.slice(0, -".json".length);
function assertNotReserved(name) {
  if (name === RESERVED) throw new NexusError(`"${RESERVED}" is reserved for .nexus/reviews/${REVIEW_INDEX}; choose another name`);
}
function filesFor(item) {
  if (item.kind !== "memory" || posix3.basename(item.location) === MEMORY_INDEX) return [item.location];
  return [item.location, posix3.join(posix3.dirname(item.location), MEMORY_INDEX)];
}
function own3(record3, key) {
  return record3 && Object.hasOwn(record3, key) ? record3[key] : void 0;
}
function readRequest(root, name) {
  assertReadableName(name, "review name");
  assertNotReserved(name);
  const file = reviewPath(root, name);
  if (!existsSync30(file)) throw new NexusError(`No review "${name}" in this repo`, 404);
  const data = readJson(file);
  const errors = validate("gate-request", data);
  if (errors.length) throw new NexusError(`.nexus/reviews/${name}.json is invalid: ${errors.join("; ")}`);
  const request = data;
  if (request.type !== "review") throw new NexusError(`.nexus/reviews/${name}.json isn't a review`);
  return request;
}
function openReview(root, input, now, env) {
  if (input.type !== "review") throw new NexusError(`A review is a gate of type "review"; a ${input.type} gate opens in a build with \`nexus gate open\`.`);
  assertNotReserved(input.name);
  const request = { ...input, opened: input.opened ?? now };
  const errors = validate("gate-request", request);
  if (errors.length) throw new NexusError(`Review request is invalid: ${errors.join("; ")}`);
  const dups = duplicateNames(request.items ?? []);
  if (dups.length) throw new NexusError(`Review rows must have unique names; repeated: ${dups.join(", ")}`);
  const items = new Map(fullInventory(root, env).items.map((i) => [i.id, i]));
  for (const row of request.items ?? []) {
    const item = items.get(row.item ?? "");
    if (!item) throw new NexusError(`Row "${row.name}" names no listed item (${row.item ?? "no id"}). \`nexus governance list --json\` shows each item's id.`);
    const refused = NOT_REVIEWABLE[item.kind];
    if (refused) throw new NexusError(`Row "${row.name}" can't be reviewed: ${refused}.`);
    if (row.target !== item.location) throw new NexusError(`Row "${row.name}": target must be the item's location, ${item.location}`);
  }
  if (existsSync30(reviewPath(root, request.name, true))) throw new NexusError(`Review "${request.name}" was already answered. Open a new review with a new name.`, 409);
  if (existsSync30(reviewPath(root, request.name))) throw new NexusError(`A review named "${request.name}" is already open in this repo`, 409);
  const index = readReviewIndex(root);
  const dir = reviewsDir(root);
  mkdirSync10(dir, { recursive: true });
  if (!existsSync30(join35(dir, ".gitignore"))) writeFileSync9(join35(dir, ".gitignore"), "*\n");
  writeJson(reviewPath(root, request.name), request);
  index[request.name] = { opened: request.opened, read: null };
  writeReviewIndex(root, index);
  return request;
}
function submitReviewAnswers(root, name, body, now, env = inventoryEnv(), walk) {
  const request = readRequest(root, name);
  if (existsSync30(reviewPath(root, name, true))) throw new NexusError(`Review "${name}" has already been answered`, 409);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new NexusError("Answers must be a JSON object");
  const { log: _log, texts: _texts, permit: _permit, targets: _targets, ...supplied } = body;
  const answers = { ...supplied, gate: name, submitted: now };
  answers["texts"] = Object.fromEntries((request.items ?? []).map((i) => [i.name, i.text]));
  const inventory = walk ? governanceInventory(root, env, { subfolders: walk.found, subfolderProblems: walk.problems }) : fullInventory(root, env);
  const items = new Map(inventory.items.map((i) => [i.id, i]));
  const targets = {};
  for (const row of request.items ?? []) {
    const item = items.get(row.item ?? "");
    if (!item) continue;
    if (item.location !== row.target) {
      throw new NexusError(`Row "${row.name}"'s target no longer matches its item (${item.location}). Open the review again.`, 409);
    }
    if (NOT_REVIEWABLE[item.kind]) continue;
    targets[row.name] = filesFor(item);
  }
  if (Object.keys(targets).length) answers["targets"] = targets;
  const errors = validate("gate-answers", answers);
  if (errors.length) throw new NexusError(`Answers are invalid: ${errors.join("; ")}`);
  const problems = checkAnswers(request, answers);
  if (problems.length) throw new NexusError(problems.join("; "));
  writeJson(reviewPath(root, name, true), answers);
  return answers;
}
function readReview(root, name) {
  const request = readRequest(root, name);
  let answers = null;
  const file = reviewPath(root, name, true);
  if (existsSync30(file)) {
    const data = readJson(file);
    const errors = validate("gate-answers", data);
    if (errors.length) throw new NexusError(`.nexus/reviews/${name}.answers.json is invalid: ${errors.join("; ")}`);
    answers = data;
  }
  const entry = own3(readReviewIndex(root), name);
  return { request, answers, opened: entry?.opened ?? request.opened, read: entry?.read ?? null };
}
function listReviews(root, problems = []) {
  const dir = reviewsDir(root);
  if (!existsSync30(dir)) return [];
  const names = readdirSync27(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".answers.json") && f !== "index.json").map((f) => f.slice(0, -".json".length)).sort();
  const out = [];
  for (const name of names) {
    try {
      out.push(readReview(root, name));
    } catch (e) {
      problems.push(`${name}.json: ${e.message}`);
    }
  }
  return out;
}
function unappliedReviews(root) {
  return listReviews(root).filter((s) => s.answers?.marks !== void 0 && s.read === null);
}
function applyReview(root, name, now) {
  const state = readReview(root, name);
  if (!state.answers?.marks) throw new NexusError(`Review "${name}" hasn't been answered yet`, 404);
  if (state.read !== null) throw new NexusError(`Review "${name}" was already applied`, 409);
  const index = readReviewIndex(root);
  index[name] = { opened: state.opened, read: now };
  writeReviewIndex(root, index);
  const targets = {};
  for (const row of state.request.items ?? []) {
    const file = own3(state.answers.targets, row.name)?.[0];
    if (file) targets[row.name] = file;
  }
  return { marks: state.answers.marks, notes: state.answers.notes ?? {}, targets };
}

// hooks/hook.ts
var IMPORTED = /^(?:ruling|review)(?: ·|$)/;
function reminderLines(root) {
  return activeBuilds(root).map((name) => {
    let stage = "unknown";
    let phase = name;
    let accepted = 0;
    let imported = false;
    try {
      const s = readSnapshot(root, name, { progress: false });
      if (s.build) {
        stage = s.build.stage;
        phase = currentPhase(s.build);
      }
      accepted = s.guardrails.filter((g) => g.state === "accepted").length;
      imported = [...s.logs.decisions, ...s.logs.issues].some((e) => e.phase === phase && IMPORTED.test(e.source)) || (s.plan?.plans ?? []).some((p) => p.phase === phase && p.record !== null);
    } catch {
    }
    const folders = stage === "plan" ? ["specs", "plans"] : stage === "build" ? ["plans"] : ["specs"];
    const parts = [
      `nexus: build ${name}`,
      `phase ${phase}`,
      `stage ${stage}`,
      `${accepted} ${accepted === 1 ? "guardrail" : "guardrails"} accepted`,
      ...folders.map((f) => `${f} \u2192 .build/${name}/documents/${f}/${phase}`),
      "rules \u2192 nexus guardrail propose",
      `show options \u2192 .build/${name}/concepts/<topic>/ + concept-pick gate; live refinements \u2192 log changes --topic`
    ];
    if (stage === "build") {
      if (!imported) parts.push("ledger \u2192 nexus ledger import, and keep the run's workspace: decommission carries it");
      parts.push(`finish \u2192 ${skillCommand("plan")} step 5`);
    }
    return parts.join(" \xB7 ");
  });
}
function permitStep(w, apply, now) {
  const until = Date.parse(w.submitted) + PERMIT_MINUTES * 6e4;
  if (!Number.isNaN(until) && now.getTime() < until) return `: make the change now, then apply with: ${apply}`;
  const when = Number.isNaN(until) ? "an unreadable time" : new Date(until).toISOString();
  return `: the permit expired at ${when}; apply the gate with: ${apply}, and open a new permit gate if the change is still needed`;
}
function reviewLines(cwd, cli) {
  try {
    const root = findReviewsRoot(cwd);
    if (!root) return [];
    const waiting = unappliedReviews(root);
    if (!waiting.length) return [];
    return [
      "nexus: the user has answered a review in the cockpit.",
      ...waiting.map((s) => {
        const name = s.request.name;
        const file = [...REVIEWS_DIR, `${name}.answers.json`].join("/");
        return `- review ${name} (submitted ${s.answers?.submitted ?? "at an unknown time"}): read ${file}, make the changes its Adjust and Remove rows ask for, then apply with: node "${cli}" review apply ${name}`;
      })
    ];
  } catch {
    return [];
  }
}
function runHook(input, opts) {
  const now = opts.now ?? /* @__PURE__ */ new Date();
  if (typeof input.cwd !== "string" || !input.cwd) return "";
  const root = findBuildRoot(input.cwd);
  const reviews = reviewLines(input.cwd, opts.cli);
  if (!root) return reviews.length ? context(reviews) : "";
  const { waiting, problems } = unreadAnswers(root);
  const lines2 = [];
  if (waiting.length || problems.length) {
    lines2.push("nexus: the user has submitted gate answers in the cockpit.");
    for (const w of waiting) {
      const apply = `node "${opts.cli}" gate apply ${w.gate} --build ${w.build}`;
      const next = w.permit ? permitStep(w, apply, now) : `. Apply with: ${apply}`;
      lines2.push(`- ${w.build} / ${w.gate} (submitted ${w.submitted}): ${w.summary}${next}`);
    }
    for (const p of problems) lines2.push(`- Could not read ${p.file}: ${p.message}`);
  }
  lines2.push(...reviews, ...reminderLines(root));
  return lines2.length ? context(lines2) : "";
}
function context(lines2) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: lines2.join("\n") } });
}

// core/vault/doctor.ts
import { spawnSync } from "node:child_process";
import { existsSync as existsSync31, readFileSync as readFileSync18 } from "node:fs";
import { join as join36 } from "node:path";
function doctorDocs(root, plugin) {
  const results = [];
  const run3 = spawnSync(process.execPath, [plugin.bundle, root, "--json"], { encoding: "utf8" });
  let ran = false;
  try {
    ran = typeof JSON.parse(run3.stdout).vault === "boolean";
  } catch {
    ran = false;
  }
  results.push(ran ? { ok: true, text: "the docs-check bundle runs" } : { ok: false, text: `the docs-check bundle didn't run: ${(run3.stderr || run3.error?.message || `exit ${String(run3.status)}`).split(/\r?\n/)[0] ?? ""}. Rebuild the plugin (pnpm build) or reinstall it.` });
  if (plugin.hooks === null) {
    results.push({ ok: true, text: "this harness has no docs hook (nothing a hook says after a write reaches the agent): run nexus docs check after writing notes" });
  } else {
    const runsCheck = (h) => {
      const words = [...(h.command ?? "").split(/\s+/), ...h.args ?? []].map((w) => w.replace(/^"|"$/g, ""));
      return words.some((w) => w.endsWith("docs-check.mjs")) && words.includes("--hook");
    };
    let wired = false;
    try {
      const config = JSON.parse(readFileSync18(plugin.hooks, "utf8"));
      wired = (config.hooks?.PostToolUse ?? []).some((e) => (e.hooks ?? []).some(runsCheck));
    } catch {
      wired = false;
    }
    results.push(wired ? { ok: true, text: "the PostToolUse hook runs docs-check.mjs --hook" } : { ok: false, text: "no PostToolUse entry runs docs-check.mjs --hook in hooks/hooks.json. Reinstall the plugin." });
  }
  const docs = join36(root, "docs");
  if (!existsSync31(docs) || !isVault(docs)) {
    results.push({ ok: true, text: "no docs vault here (docs/_meta/classes/ not found)" });
  } else {
    const { registry, findings } = readRegistry(docs);
    if (findings.length > 0) {
      results.push({ ok: false, text: `the registry has problems: ${findings.map((f) => `${f.file}: ${f.message}`).join("; ")}` });
    } else if (registry.contract !== null && registry.contract > CONTRACT_VERSION) {
      results.push({ ok: false, text: `the vault follows contract ${registry.contract}; this nexus supports ${CONTRACT_VERSION}. Update nexus.` });
    } else {
      results.push({ ok: true, text: `the registry reads: ${registry.classes.size} classes, contract ${String(registry.contract)}` });
    }
  }
  return results;
}

// core/vault/paths.ts
import { existsSync as existsSync32 } from "node:fs";
import { basename as basename6, dirname as dirname16, join as join37 } from "node:path";
function driveSpelling(path, win) {
  if (!win) return path;
  const p = path.replace(/\\/g, "/");
  const m = /^\/(?:cygdrive\/|mnt\/)?([a-zA-Z])(?:\/|$)/.exec(p);
  return m ? `${m[1]}:/${p.slice(m[0].length)}` : path;
}
function findVaultRoot(start) {
  let dir = start;
  for (; ; ) {
    if (existsSync32(join37(dir, "docs", "_meta", "classes"))) return dir;
    const parent = dirname16(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
function vaultRootOf(file) {
  let dir = dirname16(file);
  for (; ; ) {
    if (basename6(dir) === "docs" && existsSync32(join37(dir, "_meta", "classes"))) return dirname16(dir);
    const parent = dirname16(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// core/init/answers.ts
import { readFileSync as readFileSync19 } from "node:fs";
var EMPTY_ANSWERS = { answers: 1, components: [], tags: [], seeding: [] };
function parseAnswers(data) {
  const problems = validate("init-answers", data);
  if (problems.length) throw new NexusError(`The answers file is invalid: ${problems.join("; ")}`);
  return data;
}
function readAnswers2(file) {
  let data;
  try {
    data = JSON.parse(readFileSync19(file, "utf8").replace(/^﻿/, ""));
  } catch (e) {
    throw new NexusError(`Could not read the answers file ${file}: ${e.message}`);
  }
  return parseAnswers(data);
}
function answersText(a) {
  return `${JSON.stringify({ answers: a.answers, components: a.components, tags: a.tags, seeding: a.seeding }, null, 2)}
`;
}

// core/init/init.ts
import { existsSync as existsSync33, mkdirSync as mkdirSync11, readdirSync as readdirSync28, readFileSync as readFileSync20, rmdirSync, rmSync as rmSync6, statSync as statSync14, writeFileSync as writeFileSync10 } from "node:fs";
import { dirname as dirname17, join as join38, relative as relative7 } from "node:path";

// core/init/standard.ts
var REGISTRY_ENTRIES = ["classes", "tags.md", "components.md", "contract.md"];
var REPO_NAME_TOKEN = "__REPO_NAME__";

// core/init/init.ts
var GITIGNORE_LINES = [".scratch/", "docs/.obsidian/workspace*.json"];
var IGNORE_LINES = ["docs/governance/archive/", "docs/superpowers/archive/"];
var flow = (items) => `[${items.map((i) => JSON.stringify(i)).join(", ")}]`;
function filesUnder(dir, rel = "") {
  return readdirSync28(join38(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, r) : [r];
  });
}
function registryFiles(standard, a) {
  const out = /* @__PURE__ */ new Map();
  for (const entry of REGISTRY_ENTRIES) {
    const src = join38(standard, entry);
    const rels = statSync14(src).isDirectory() ? filesUnder(src).map((f) => `${entry}/${f}`) : [entry];
    for (const rel of rels) out.set(`docs/_meta/${rel}`, readFileSync20(join38(standard, rel), "utf8"));
  }
  const set = (rel, key, items) => {
    out.set(rel, (out.get(rel) ?? "").replace(new RegExp(`^${key}: \\[\\]$`, "m"), `${key}: ${flow(items)}`));
  };
  set("docs/_meta/components.md", "components", a.components);
  set("docs/_meta/tags.md", "vocabulary", a.tags);
  return out;
}
function folderKeeps(registry) {
  const out = /* @__PURE__ */ new Map();
  for (const [rel, text] of registry) {
    const folder = rel.startsWith("docs/_meta/classes/") ? /^folder:[ \t]*(\S+)[ \t]*$/m.exec(text)?.[1] : void 0;
    if (folder) out.set(`docs/${folder.replace(/^\/+|\/+$/g, "")}/.gitkeep`, "");
  }
  return out;
}
function obsidianFiles(standard, repoName) {
  const dir = join38(standard, "obsidian", "vault");
  const name = JSON.stringify(repoName).slice(1, -1);
  return new Map(filesUnder(dir).map((rel) => [`docs/.obsidian/${rel}`, readFileSync20(join38(dir, rel), "utf8").split(REPO_NAME_TOKEN).join(name)]));
}
var read = (path) => existsSync33(path) ? readFileSync20(path, "utf8") : null;
function sameAnswers(text, answers) {
  try {
    return answersText(parseAnswers(JSON.parse(text.replace(/^﻿/, "")))) === answersText(answers);
  } catch {
    return false;
  }
}
function existingContent(root, harness) {
  const problems = [];
  const docs = join38(root, "docs");
  if (existsSync33(docs)) {
    const held = readdirSync28(docs, { withFileTypes: true }).filter((e) => !e.name.startsWith(".") && e.name !== "README.md").map((e) => e.isDirectory() ? `${e.name}/` : e.name).sort();
    if (held.length) problems.push(`docs/ already holds ${held.join(", ")}: init sets up an empty vault, so move them out first and piece them in after (nothing was written)`);
  }
  return [...problems, ...unmarkedRules(root, harness)];
}
function unmarkedRules(root, harness) {
  const problems = [];
  const target = ruleTarget(harness);
  const rules = target === null ? null : join38(root, target.dir);
  if (target !== null && rules !== null && existsSync33(rules)) {
    const ours = target.prefix ? `${target.dir}/${target.prefix}*.md files are ones nexus generates` : `${target.dir}/ holds only files nexus generates`;
    for (const e of readdirSync28(rules, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isFile() && e.name.endsWith(".md") && e.name.startsWith(target.prefix) && !readMarker(readFileSync20(join38(rules, e.name), "utf8"))) {
        problems.push(`${target.dir}/${e.name} has no generated marker: ${ours}, so move it first`);
      }
    }
  }
  return problems;
}
function sharedFiles(standard, harness) {
  const own4 = harness === "claude-code" ? [[".claude/settings.json", addSettings], ["CLAUDE.md", (t) => addBlock(t, readFileSync20(join38(standard, "claude-block.md"), "utf8"))]] : [["AGENTS.md", (t) => addBlock(t, readFileSync20(join38(standard, `${harness}-block.md`), "utf8"))]];
  return [...own4, [".gitignore", (t) => addLines(t, GITIGNORE_LINES)], [".ignore", (t) => addLines(t, IGNORE_LINES)]];
}
function planShared(root, standard, harness, plan) {
  for (const [path, add2] of sharedFiles(standard, harness)) {
    const r = add2(read(join38(root, path)));
    if (r.status === "conflict") plan.problems.push(`${path}: ${r.reason ?? "conflict"}`);
    else plan.actions.push({ path, kind: r.status, data: r.text ?? "" });
  }
}
function planAddHarness(root, standard, harness) {
  const plan = { actions: [], problems: unmarkedRules(root, harness) };
  planShared(root, standard, harness, plan);
  if (!plan.problems.length && plan.actions.every((a) => a.kind === "present")) {
    return { actions: [], problems: [`this repo is already set up for ${harness} (docs/_meta/ and AGENTS.md's nexus block are there)`] };
  }
  return plan;
}
function planInit(root, opts) {
  const harness = opts.harness ?? currentHarness();
  if (existsSync33(join38(root, "docs", "_meta"))) {
    if (harness !== "claude-code") return planAddHarness(root, opts.standard, harness);
    return { actions: [], problems: ["docs/_meta/ already exists: this repo is already set up (init runs once per repo)"] };
  }
  const actions = [];
  const problems = [];
  const registry = registryFiles(opts.standard, opts.answers);
  const creates = new Map([...registry, ...folderKeeps(registry), ...obsidianFiles(opts.standard, opts.repoName), ...opts.downloads ?? []]);
  for (const [path, data] of creates) {
    if (existsSync33(join38(root, path))) problems.push(`${path} already exists`);
    else actions.push({ path, kind: "create", data });
  }
  problems.push(...existingContent(root, harness));
  const answers = ".nexus/init-answers.json";
  const current = read(join38(root, answers));
  if (current === null) actions.push({ path: answers, kind: "create", data: answersText(opts.answers) });
  else if (sameAnswers(current, opts.answers)) actions.push({ path: answers, kind: "present", data: current });
  else problems.push(`${answers} already exists with other answers`);
  const plan = { actions, problems };
  planShared(root, opts.standard, harness, plan);
  return plan;
}
function ensureDir(dir, made) {
  if (existsSync33(dir)) return;
  ensureDir(dirname17(dir), made);
  mkdirSync11(dir);
  made.push(dir);
}
function applyPlan(root, plan, writer = writeFileSync10) {
  if (plan.problems.length) throw new NexusError(`init stopped on ${plan.problems.length} problem(s); nothing was written`);
  const created = [];
  const dirs = [];
  const restore = [];
  try {
    for (const a of plan.actions) {
      if (a.kind === "present") continue;
      const abs = join38(root, a.path);
      if (a.kind === "add") restore.push({ abs, text: readFileSync20(abs, "utf8") });
      ensureDir(dirname17(abs), dirs);
      if (a.kind === "create") created.push(abs);
      writer(abs, a.data);
    }
  } catch (e) {
    const stuck = [];
    const attempt2 = (abs, undo) => {
      try {
        undo();
      } catch {
        stuck.push(relative7(root, abs).replace(/\\/g, "/"));
      }
    };
    for (const f of created.reverse()) attempt2(f, () => rmSync6(f, { force: true }));
    for (const r of restore) attempt2(r.abs, () => writeFileSync10(r.abs, r.text));
    for (const d of dirs.reverse()) {
      try {
        rmdirSync(d);
      } catch {
      }
    }
    const first = `init failed while writing (${e.message})`;
    throw new NexusError(stuck.length ? `${first}; it removed what it could, but couldn't restore ${stuck.join(", ")}: put those right by hand` : `${first}; everything it wrote was removed and the shared files were restored`);
  }
}
var GROUPS = ["docs/_meta/", "docs/.obsidian/plugins/", "docs/.obsidian/themes/", "docs/.obsidian/"];
function describePlan(plan) {
  const rows = /* @__PURE__ */ new Map();
  for (const a of plan.actions) {
    const group = a.kind === "create" ? GROUPS.find((g) => a.path.startsWith(g)) ?? a.path : a.path;
    const key = `${a.kind} ${group}`;
    rows.set(key, { kind: a.kind, group, count: (rows.get(key)?.count ?? 0) + 1 });
  }
  return [...rows.values()].map((r) => `  ${r.kind.padEnd(8)} ${r.group}${r.group.endsWith("/") ? ` (${r.count} files)` : ""}`);
}

// core/init/obsidian.ts
import { existsSync as existsSync34, readFileSync as readFileSync21 } from "node:fs";
import { isAbsolute as isAbsolute6, join as join39, relative as relative8, resolve as resolve12 } from "node:path";
var OBSIDIAN = "docs/.obsidian";
function readPins(standard) {
  const file = join39(standard, "obsidian", "plugins.json");
  let data;
  try {
    data = JSON.parse(readFileSync21(file, "utf8"));
  } catch (e) {
    throw new NexusError(`Could not read the pinned plugin list ${file}: ${e.message}`);
  }
  const problems = validate("obsidian-pins", data);
  if (problems.length) throw new NexusError(`The pinned plugin list is invalid: ${problems.join("; ")}`);
  return data;
}
function pinnedDownloads(pins) {
  const plugins = pins.plugins.flatMap(
    (p) => p.files.map((f) => ({ path: `${OBSIDIAN}/plugins/${p.id}/${f.name}`, url: `https://github.com/${p.repo}/releases/download/${p.version}/${f.name}`, sha256: f.sha256 }))
  );
  const t = pins.theme;
  const theme = t.files.map((f) => ({ path: `${OBSIDIAN}/themes/${t.name}/${f.name}`, url: `https://raw.githubusercontent.com/${t.repo}/${t.commit}/${f.name}`, sha256: f.sha256 }));
  return [...plugins, ...theme];
}
async function downloadAll(list2, fetcher) {
  const files = /* @__PURE__ */ new Map();
  const problems = [];
  let unreachable = false;
  for (const d of list2) {
    let bytes;
    try {
      bytes = await fetcher(d.url);
    } catch (e) {
      if (!(e instanceof HttpError)) unreachable = true;
      problems.push(`${d.url} couldn't be downloaded: ${e.message}`);
      continue;
    }
    const got = sha256(bytes);
    if (got !== d.sha256) {
      problems.push(`${d.url} doesn't match its pinned hash (expected ${d.sha256.slice(0, 12)}\u2026, got ${got.slice(0, 12)}\u2026)`);
      continue;
    }
    files.set(d.path, bytes);
  }
  return { files, problems, unreachable };
}
var HttpError = class extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
};
function httpFetcher(timeoutMs) {
  return async (url) => {
    let res;
    try {
      res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      if (e.name === "TimeoutError") throw new Error(`timed out after ${timeoutMs / 1e3}s`);
      throw e;
    }
    if (!res.ok) throw new HttpError(res.status);
    return new Uint8Array(await res.arrayBuffer());
  };
}
var fetchBytes = httpFetcher(6e4);
function mirrorFetcher(dir) {
  const base = resolve12(dir);
  return async (url) => {
    const path = resolve12(base, ...url.replace(/^https:\/\//, "").split("/"));
    if (relative8(base, path).startsWith("..") || isAbsolute6(relative8(base, path))) throw new Error(`${url} points outside the mirror`);
    if (!existsSync34(path)) throw new Error(`not in the mirror (${path})`);
    return new Uint8Array(readFileSync21(path));
  };
}

// core/init/run.ts
import { existsSync as existsSync35, readFileSync as readFileSync22 } from "node:fs";
import { basename as basename7, join as join40, resolve as resolve13 } from "node:path";
async function runInit(root, opts) {
  const harness = opts.harness ?? currentHarness();
  const base = { standard: opts.standard, answers: opts.answers, repoName: basename7(resolve13(root)), harness };
  const pre = planInit(root, { ...base, downloads: null });
  const addsHarness = harness !== "claude-code" && existsSync35(join40(root, "docs", "_meta"));
  if (opts.fetcher === null || addsHarness) {
    const write = !opts.check && !pre.problems.length;
    if (write) applyPlan(root, pre);
    return { plan: pre, downloads: null, written: write, unreachable: false };
  }
  const list2 = pinnedDownloads(readPins(opts.standard));
  if (opts.check || pre.problems.length) return { plan: pre, downloads: list2.length, written: false, unreachable: false };
  const got = await downloadAll(list2, opts.fetcher);
  if (got.problems.length) return { plan: { actions: pre.actions, problems: got.problems }, downloads: list2.length, written: false, unreachable: got.unreachable };
  const plan = planInit(root, { ...base, downloads: got.files });
  if (!plan.problems.length) applyPlan(root, plan);
  return { plan, downloads: list2.length, written: !plan.problems.length, unreachable: false };
}
async function runObsidianInstall(root, opts) {
  const result = { present: [], missing: [], problems: [], written: false, unreachable: false };
  if (!isVault(join40(root, "docs"))) return { ...result, problems: ["docs/_meta/classes/ not found: run nexus init first"] };
  const todo = [];
  for (const d of pinnedDownloads(readPins(opts.standard))) {
    const abs = join40(root, d.path);
    if (!existsSync35(abs)) {
      todo.push(d);
      result.missing.push(d.path);
    } else if (sha256(readFileSync22(abs)) === d.sha256) result.present.push(d.path);
    else result.problems.push(`${d.path} is there with other content; nexus won't replace it`);
  }
  if (result.problems.length || opts.check || !todo.length) return result;
  const got = await downloadAll(todo, opts.fetcher);
  if (got.problems.length) return { ...result, problems: got.problems, unreachable: got.unreachable };
  applyPlan(root, { actions: [...got.files].map(([path, data]) => ({ path, kind: "create", data })), problems: [] });
  return { ...result, written: true };
}

// core/vault/format.ts
function formatReport(r) {
  if (!r.vault) return [...r.notices];
  const lines2 = [];
  let current = "";
  for (const f of r.findings) {
    if (f.file !== current) {
      lines2.push(f.file);
      current = f.file;
    }
    lines2.push(`  ${f.level.padEnd(5)}  ${f.rule}${f.line === void 0 ? "" : `  line ${f.line}`}: ${f.message}`);
  }
  const blocks = r.findings.filter((f) => f.level === "block").length;
  lines2.push(...r.notices, `${r.notes} notes checked: ${blocks} blocking, ${r.findings.length - blocks} warnings`);
  return lines2;
}
function exitCode(r) {
  return r.findings.some((f) => f.level === "block") ? 1 : 0;
}

// core/vault/touched.ts
import { readFileSync as readFileSync23 } from "node:fs";
import { join as join41 } from "node:path";
var CHANGE_STREAM = "docs/governance/change";
var LEFT_OUT = ["docs", ".build"];
var under4 = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);
var cleanSource = (s) => s.trim().replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
function thingNotes(docs) {
  const { registry } = readRegistry(docs);
  const things = [];
  for (const rel of walkVault(docs).notes) {
    const n = { rel, file: `docs/${rel}`, fm: readFrontmatter(readFileSync23(join41(docs, rel), "utf8")) };
    const source = n.fm.data?.["source"];
    if (noteClass(n, registry)?.thing && typeof source === "string" && cleanSource(source) !== "") things.push({ note: n, source: cleanSource(source) });
  }
  return things;
}
function baseCommit(root, since) {
  if (since !== void 0) {
    const base = revParse(root, since);
    if (!base) throw new NexusError(`"${since}" names no commit in this repository`);
    return { base, from: "since" };
  }
  const last = gitTry(root, ["log", "-1", "--format=%H", "--", CHANGE_STREAM]);
  if (last.ok && last.out) return { base: last.out, from: "change-stream" };
  const setup = fileAddedCommit(root, `docs/${META}/contract.md`) ?? fileAddedCommit(root, `docs/${META}`);
  if (setup) return { base: setup, from: "vault-setup" };
  throw new NexusError("The vault has no commits yet: commit it, or pass --since <ref>");
}
function changedPaths(root, base) {
  const byPath = /* @__PURE__ */ new Map();
  const diff = gitTry(root, ["diff", "--name-status", "--no-renames", "-z", base, "--"], { raw: true });
  if (!diff.ok) throw new NexusError(`git diff failed: ${diff.err}`);
  const parts = diff.out.split("\0");
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const status = (parts[i] ?? "").trim().slice(0, 1);
    const path = parts[i + 1] ?? "";
    if (status && path) byPath.set(path, status);
  }
  const untracked = gitTry(root, ["ls-files", "--others", "--exclude-standard", "-z"], { raw: true });
  if (untracked.ok) {
    for (const path of untracked.out.split("\0")) if (path) byPath.set(path, "A");
  }
  return [...byPath].filter(([path]) => !LEFT_OUT.some((p) => under4(path, p))).map(([path, status]) => ({ status, path })).sort((a, b) => a.path.localeCompare(b.path));
}
function touchedNotes(root, opts = {}) {
  const docs = join41(root, "docs");
  if (!isVault(docs)) throw new NexusError("not a nexus vault: docs/_meta/classes/ not found");
  if (!insideGit(root)) throw new NexusError("docs touched needs a git repository");
  const { base, from } = baseCommit(root, opts.since);
  const changed = changedPaths(root, base);
  const things = thingNotes(docs);
  const covered = /* @__PURE__ */ new Set();
  const notes = [];
  for (const { note: n, source } of things) {
    const paths = changed.filter((c) => under4(c.path, source));
    if (!paths.length) continue;
    for (const p of paths) covered.add(p.path);
    const component = n.fm.data?.["component"];
    notes.push({ note: n.file, component: typeof component === "string" ? component : null, source, paths });
  }
  notes.sort((a, b) => a.note.localeCompare(b.note));
  return { base, from, notes, uncovered: changed.filter((c) => !covered.has(c.path)) };
}
function formatTouched(r) {
  const count2 = (/* @__PURE__ */ new Set([...r.notes.flatMap((n) => n.paths.map((p) => p.path)), ...r.uncovered.map((p) => p.path)])).size;
  const how = r.from === "since" ? "--since" : r.from === "change-stream" ? "the change stream's last commit" : "the commit that set the vault up";
  const lines2 = [`nexus docs touched: since ${r.base.slice(0, 7)} (${how}), ${count2} changed path${count2 === 1 ? "" : "s"}`];
  for (const n of r.notes) {
    lines2.push(`  note       ${n.note} (${n.component ?? "no component"}, ${n.source})`);
    for (const p of n.paths) lines2.push(`    ${p.status} ${p.path}`);
  }
  for (const p of r.uncovered) lines2.push(`  uncovered  ${p.status} ${p.path}`);
  return lines2;
}

// core/vault/audit.ts
import { existsSync as existsSync36, readFileSync as readFileSync24 } from "node:fs";
import { basename as basename8, join as join42 } from "node:path";
var LEFT_OUT2 = ["docs", ".build"];
var SAMPLE = 3;
var OPEN = /* @__PURE__ */ new Set(["open", "deferred"]);
var PATH_TOKEN = /(?:^|[\s`'"(])((?:[\w.-]+\/)+[\w.-]+|[\w-]+\.(?:ts|tsx|js|mjs|cjs|json|md|css|html|py|sql|yml|yaml|toml|ps1|sh))(?=$|[\s`'"),;:])/g;
var lines = (out) => out.split("\0").filter(Boolean);
var str = (v) => typeof v === "string" ? v : null;
function repoFiles(root) {
  const r = gitTry(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { raw: true });
  if (!r.ok) throw new NexusError(`git ls-files failed: ${r.err}`);
  return [...new Set(lines(r.out))].filter((p) => existsSync36(join42(root, p)) && !LEFT_OUT2.some((x) => under4(p, x))).sort();
}
function lastCommit(root, path) {
  const r = gitTry(root, ["log", "-1", "--format=%H", "--", path]);
  return r.ok && r.out ? r.out : null;
}
function count(root, args) {
  const r = gitTry(root, ["rev-list", "--count", ...args]);
  return r.ok && r.out ? Number(r.out) : 0;
}
function sourceState(root, source) {
  if (existsSync36(join42(root, source))) return "present";
  const r = gitTry(root, ["log", "-1", "--format=%H", "--all", "--", source]);
  return r.ok && r.out !== "" ? "gone" : "not-a-path";
}
function rollUp(files, covered) {
  const out = [];
  const walk = (prefix, members) => {
    const direct = [];
    const groups = /* @__PURE__ */ new Map();
    for (const f of members) {
      const rest = prefix ? f.slice(prefix.length + 1) : f;
      const slash = rest.indexOf("/");
      if (slash < 0) direct.push(f);
      else {
        const dir = prefix ? `${prefix}/${rest.slice(0, slash)}` : rest.slice(0, slash);
        groups.set(dir, [...groups.get(dir) ?? [], f]);
      }
    }
    for (const f of direct) if (!covered(f)) out.push({ path: f, folder: false, files: 1, sample: [] });
    for (const [dir, inside] of groups) {
      const [only] = inside;
      if (inside.length === 1 && only !== void 0) {
        if (!covered(only)) out.push({ path: only, folder: false, files: 1, sample: [] });
      } else if (inside.every((f) => !covered(f))) out.push({ path: dir, folder: true, files: inside.length, sample: inside.slice(0, SAMPLE) });
      else if (inside.some((f) => !covered(f))) walk(dir, inside);
    }
  };
  walk("", files);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}
function issuePaths(root, text) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const m of text.matchAll(PATH_TOKEN)) {
    const path = cleanSource((m[1] ?? "").replace(/[.]+$/, ""));
    if (!path || seen.has(path) || /^https?:/.test(path)) continue;
    seen.add(path);
    out.push({ path, exists: existsSync36(join42(root, path)) });
  }
  return out;
}
function sinceCount(root, since) {
  return since ? count(root, [`--since=${since}`, "HEAD"]) : 0;
}
function logIssues(root) {
  const file = join42(root, "docs", "governance", "issues.json");
  if (!existsSync36(file)) return [];
  let data;
  try {
    data = JSON.parse(readFileSync24(file, "utf8"));
  } catch {
    throw new NexusError("docs/governance/issues.json is not valid JSON");
  }
  const entries = data.entries;
  if (!Array.isArray(entries)) return [];
  const out = [];
  for (const e of entries) {
    const name = str(e["name"]);
    const status = str(e["status"]) ?? "";
    if (!name || !OPEN.has(status)) continue;
    const text = str(e["text"]) ?? "";
    const since = str(e["time"]);
    out.push({ name, from: "log", status, text, since, commitsSince: sinceCount(root, since), paths: issuePaths(root, text) });
  }
  return out;
}
function auditVault(root) {
  const docs = join42(root, "docs");
  if (!insideGit(root)) throw new NexusError("docs audit needs a git repository");
  if (!isVault(docs)) throw new NexusError("not a nexus vault: docs/_meta/classes/ not found");
  const head = lastCommitOf(root);
  const things = thingNotes(docs);
  const notes = things.map(({ note: n, source }) => {
    const noteCommit = lastCommit(root, n.file);
    const state = sourceState(root, source);
    const status = state === "present" ? gitTry(root, ["status", "--porcelain", "--", source]) : null;
    return {
      note: n.file,
      class: str(n.fm.data?.["class"]) ?? "",
      component: str(n.fm.data?.["component"]),
      source,
      state,
      noteCommit,
      sourceCommits: noteCommit && state !== "not-a-path" ? count(root, [`${noteCommit}..HEAD`, "--", source]) : 0,
      uncommitted: status !== null && status.ok && status.out !== ""
    };
  }).sort((a, b) => a.note.localeCompare(b.note));
  const files = repoFiles(root);
  const sources = things.map((t) => t.source);
  const covered = (p) => sources.some((s) => under4(p, s));
  const uncovered = { files: files.filter((f) => !covered(f)).length, entries: rollUp(files, covered) };
  const report = checkVault(root);
  const links = report.findings.filter((f) => f.rule === "link-unresolved").map((f) => ({ file: f.file, line: f.line ?? null, message: f.message }));
  const check = { blocks: report.findings.filter((f) => f.level === "block").length, warnings: report.findings.filter((f) => f.level === "warn").length };
  let generated = [];
  try {
    generated = planGenerate(root).issues;
  } catch {
    generated = [];
  }
  const issues = logIssues(root);
  const rules = [];
  for (const rel of walkVault(docs).notes) {
    const fm = readFrontmatter(readFileSync24(join42(docs, rel), "utf8"));
    const cls = str(fm.data?.["class"]);
    const status = str(fm.data?.["status"]) ?? "";
    const file = `docs/${rel}`;
    const name = basename8(rel, ".md");
    if (cls === "issue" && OPEN.has(status)) {
      const at = gitTry(root, ["log", "-1", "--format=%cI", "--", file]);
      const since = at.ok && at.out ? at.out : null;
      const text = fm.body.join("\n").trim();
      issues.push({ name, from: "note", status, text, file, since, commitsSince: sinceCount(root, since), paths: issuePaths(root, text) });
    }
    if (cls === "rule" && status === "active") {
      const raw2 = fm.data?.["paths"];
      const paths = (Array.isArray(raw2) ? raw2 : raw2 === void 0 || raw2 === null ? [] : [raw2]).filter((p) => typeof p === "string");
      const res = paths.map((p) => globToRegExp(cleanSource(p)));
      rules.push({
        name,
        file,
        title: (fm.body.find((l) => l.startsWith("# ")) ?? "").slice(2).trim(),
        tier: str(fm.data?.["tier"]) ?? "",
        paths,
        matches: paths.length ? files.filter((f) => res.some((re) => re.test(f))).length : null
      });
    }
  }
  issues.sort((a, b) => a.name.localeCompare(b.name));
  rules.sort((a, b) => a.name.localeCompare(b.name));
  const components = [.../* @__PURE__ */ new Set([...notes.map((n) => n.component).filter((c) => c !== null)])].sort();
  return { head, components, notes, uncovered, links, check, generated, issues, rules };
}
function lastCommitOf(root) {
  const r = gitTry(root, ["rev-parse", "--verify", "-q", "HEAD"]);
  return r.ok && r.out ? r.out : null;
}
var plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
function formatAudit(r) {
  const out = [`nexus docs audit: ${plural(r.notes.length, "thing note")}, ${plural(r.uncovered.files, "uncovered file")}, ${plural(r.issues.length, "open issue")}, ${plural(r.rules.length, "active rule")}`];
  for (const n of r.notes) {
    if (n.state === "present" && !n.sourceCommits && !n.uncommitted) continue;
    const why = n.state === "gone" ? "source gone" : n.state === "not-a-path" ? "source is not a repo path" : [n.sourceCommits ? `${plural(n.sourceCommits, "commit")} since ${n.noteCommit?.slice(0, 7)}` : "", n.uncommitted ? "uncommitted changes" : ""].filter(Boolean).join(", ");
    out.push(`  note       ${n.note} (${n.source}): ${why}`);
  }
  for (const e of r.uncovered.entries) out.push(`  uncovered  ${e.path}${e.folder ? `/ (${plural(e.files, "file")})` : ""}`);
  for (const l of r.links) out.push(`  link       ${l.file}${l.line ? `:${l.line}` : ""}: ${l.message}`);
  for (const g of r.generated) out.push(`  generated  ${g.kind} ${g.file}`);
  for (const i of r.issues) {
    const gone = i.paths.filter((p) => !p.exists).map((p) => p.path);
    const since = i.since ? `${plural(i.commitsSince, "commit")} since ${i.since.slice(0, 10)}` : "no date";
    out.push(`  issue      ${i.name} (${i.from}, ${i.status}): ${since}${gone.length ? `; names missing ${gone.join(", ")}` : ""}`);
  }
  const scoped = r.rules.filter((x) => x.matches !== null);
  if (r.rules.length) out.push(`  rules      ${r.rules.length} active: ${r.rules.length - scoped.length} with no paths, ${scoped.length} scoped`);
  for (const x of scoped) if (x.matches === 0) out.push(`  rule       ${x.name}: its paths match no file (${x.paths.join(", ")})`);
  if (r.check.blocks || r.check.warnings) out.push(`  check      ${plural(r.check.blocks, "block")}, ${plural(r.check.warnings, "warning")}: run nexus docs check`);
  return out;
}

// core/governance/size.ts
function formatSize(bytes) {
  if (bytes < 1e3) return `${bytes} B`;
  const kb = (bytes / 1e3).toFixed(1);
  if (Number(kb) < 1e3) return `${kb} kB`;
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

// core/governance/format.ts
var RECORD_WORDS = { recorded: "recorded", generated: "generated", outside: "outside", build: "build" };
function line(i) {
  const notes = [
    ...i.paths ? [`paths ${i.paths.join(", ")}`] : [],
    ...i.launchedFrom ? [`only when launched from ${i.launchedFrom}`] : [],
    ...i.conditional ? [i.conditional] : [],
    ...i.source ? [i.kind === "generated" ? `generated from ${i.source}` : `imported by ${i.source}`] : []
  ];
  return `  ${RECORD_WORDS[i.record].padEnd(9)} ${[i.title, i.location, formatSize(i.size), ...notes].join(" \xB7 ")}`;
}
function outsideOnly(inv) {
  return { ...inv, items: inv.items.filter((i) => i.record === "outside") };
}
function formatSetting(setting) {
  const where = setting.from ? `from ${setting.from}` : "Claude Code's default; a --settings file given at launch isn't visible here";
  return `Project instructions setting: ${setting.value} (${where})`;
}
function formatInventory(inv, opts = {}) {
  const items = opts.outside ? outsideOnly(inv).items : inv.items;
  const out = [];
  for (const scope of SCOPE_ORDER) {
    const group = items.filter((i) => i.scope === scope);
    if (group.length === 0) continue;
    out.push(SCOPE_TITLES[scope], ...group.map(line));
  }
  const n = (r) => inv.items.filter((i) => i.record === r).length;
  for (const p of inv.problems) out.push(`  problem   ${p.location}: ${p.message}`);
  out.push(`${inv.items.length} standing instructions: ${n("recorded")} recorded, ${n("generated")} generated, ${n("outside")} outside the record, ${n("build")} this build${opts.outside ? ` (showing the ${items.length} outside the record)` : ""}`);
  return out;
}

// scripts/docs-check.ts
import { parseArgs } from "node:util";
import { existsSync as existsSync37 } from "node:fs";
import { isAbsolute as isAbsolute8, join as join44, relative as relative10, resolve as resolve15 } from "node:path";

// core/vault/hook.ts
import { relative as relative9, resolve as resolve14 } from "node:path";
var line2 = (f, target) => `- ${f.file === target ? "" : `${f.file}: `}${f.rule}${f.line === void 0 ? "" : ` (line ${f.line})`}: ${f.message}`;
function runDocsHook(raw2, win = process.platform === "win32") {
  let input;
  try {
    input = JSON.parse(raw2);
  } catch {
    return "";
  }
  const given = input.tool_input?.file_path;
  if (typeof given !== "string" || !given.toLowerCase().endsWith(".md")) return "";
  const cwd = typeof input.cwd === "string" ? input.cwd : process.cwd();
  const path = resolve14(driveSpelling(cwd, win), driveSpelling(given, win));
  const root = vaultRootOf(path);
  if (!root) return "";
  const report = checkVault(root, { file: path });
  const blocks = report.findings.filter((f) => f.level === "block");
  const warns = report.findings.filter((f) => f.level === "warn");
  if (blocks.length === 0 && warns.length === 0) return "";
  const file = relative9(root, path).replace(/\\/g, "/");
  const reply = {};
  if (blocks.length > 0) {
    reply["decision"] = "block";
    reply["reason"] = [`nexus docs check: ${file} doesn't follow the vault standard (docs/_meta/classes/):`, ...blocks.map((f) => line2(f, file)), "Fix the note now."].join("\n");
  }
  if (warns.length > 0) {
    reply["hookSpecificOutput"] = { hookEventName: "PostToolUse", additionalContext: [`nexus docs check warnings for ${file}:`, ...warns.map((f) => line2(f, file))].join("\n") };
  }
  return JSON.stringify(reply);
}

// hooks/adapters/antigravity.ts
var record = (v) => typeof v === "object" && v !== null ? v : {};
var WRITE_TOOLS = {
  write_file: "Write",
  write_to_file: "Write",
  edit_file: "Edit",
  replace_file_content: "Edit",
  multi_replace_file_content: "Edit"
};
function workspace(raw2) {
  const cwd = raw2["cwd"];
  if (typeof cwd === "string" && cwd) return cwd;
  const paths = raw2["workspacePaths"];
  return Array.isArray(paths) && typeof paths[0] === "string" ? paths[0] : void 0;
}
function firstOfPrompt(raw2) {
  return record(raw2)["invocationNum"] === 0;
}
function denial(reason2) {
  return JSON.stringify({ decision: "deny", reason: reason2 });
}
var antigravityAdapter = {
  harness: "antigravity",
  toGuardInputs(raw2) {
    const o = record(raw2);
    const call = record(o["toolCall"]);
    const name = call["name"];
    const args = record(call["args"]);
    const cwd = workspace(o);
    if (typeof name !== "string") return [];
    const write = WRITE_TOOLS[name];
    if (write) {
      const path = args["Path"];
      return typeof path === "string" && path ? [{ cwd, tool_name: write, tool_input: { file_path: path } }] : [];
    }
    if (name === "run_command") {
      const command = args["CommandLine"];
      const shell = process.platform === "win32" ? "PowerShell" : "Bash";
      return typeof command === "string" && command ? [{ cwd, tool_name: shell, tool_input: { command } }] : [];
    }
    return [];
  },
  // Hooks run from the plugin's folder, so the process folder says nothing about the workspace: read any cwd or
  // workspacePaths the broken input still holds, and refuse when there are none.
  foldersFromText(raw2) {
    const found = [];
    const push = (quoted) => {
      try {
        const path = JSON.parse(`"${quoted ?? ""}"`);
        if (path && !found.includes(path)) found.push(path);
      } catch {
      }
    };
    for (const m of raw2.matchAll(/"cwd"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) push(m[1]);
    for (const list2 of raw2.matchAll(/"workspacePaths"\s*:\s*\[([^\]]*)/g)) {
      for (const item of (list2[1] ?? "").matchAll(/"((?:[^"\\]|\\.)*)"/g)) push(item[1]);
    }
    return found.length ? found : null;
  },
  toGuardOutput(guardOutput) {
    if (!guardOutput) return JSON.stringify({ decision: "allow" });
    let reason2 = guardOutput;
    try {
      const r = record(record(JSON.parse(guardOutput))["hookSpecificOutput"])["permissionDecisionReason"];
      if (typeof r === "string") reason2 = r;
    } catch {
    }
    return denial(reason2);
  },
  // Antigravity may ignore a non-zero exit, so a refusal is always a deny on stdout with exit 0.
  refusal: (message2) => ({ code: 0, stdout: denial(message2.trim()), stderr: "" }),
  toHookInput: (raw2) => firstOfPrompt(raw2) ? { cwd: workspace(record(raw2)) } : null,
  // The hook speaks Claude Code's UserPromptSubmit JSON: unwrap its additionalContext into a system message, the step
  // agy keeps in the conversation without showing it as the user's words (agy-customizations hooks.md, read 2026-11-21).
  toHookOutput(text) {
    if (!text) return "{}";
    let message2 = text;
    try {
      const c = record(record(JSON.parse(text))["hookSpecificOutput"])["additionalContext"];
      if (typeof c === "string") message2 = c;
    } catch {
    }
    return JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: message2 } }] });
  },
  // PostToolUse returns only {}, so nothing a docs check says could reach the agent.
  toDocsInputs: () => []
};

// hooks/adapters/claude-code.ts
function claudeDeny(reason2) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason2 } });
}
var claudeCodeAdapter = {
  harness: "claude-code",
  toGuardInputs: (raw2) => [raw2],
  // The guard already writes Claude Code's form: passed through untouched.
  toGuardOutput: (guardOutput) => guardOutput,
  // Exit 2 with the reason on stderr: Claude Code treats it as a block.
  refusal: (message2) => ({ code: 2, stdout: "", stderr: message2 }),
  toHookInput: (raw2) => typeof raw2 === "object" && raw2 !== null ? raw2 : {},
  toHookOutput: (text) => text,
  toDocsInputs: (raw2) => [raw2]
};

// hooks/adapters/codex.ts
import { isAbsolute as isAbsolute7, join as join43 } from "node:path";
var record2 = (v) => typeof v === "object" && v !== null ? v : {};
var HEADER = /^\*\*\* (Add File|Update File|Delete File|Move to): (.+?)\s*$/;
function patchFiles(patch) {
  const out = [];
  for (const line3 of patch.split(/\r?\n/)) {
    const m = HEADER.exec(line3);
    if (m?.[1] && m[2]) out.push({ path: m[2], tool: m[1] === "Add File" ? "Write" : "Edit" });
  }
  return out;
}
var SHELL_TOOLS2 = /* @__PURE__ */ new Set(["Bash", "shell", "exec_command", "local_shell", "container.exec"]);
function commandOf(input) {
  const c = input["command"] ?? input["cmd"];
  if (typeof c === "string") return c || null;
  if (Array.isArray(c) && c.every((x) => typeof x === "string")) return c.at(-1) || null;
  return null;
}
function guardInputs(raw2) {
  const o = record2(raw2);
  const name = o["tool_name"];
  const input = record2(o["tool_input"]);
  const cwd = typeof o["cwd"] === "string" ? o["cwd"] : void 0;
  if (name === "apply_patch") {
    const patch = input["command"] ?? input["patch"] ?? input["input"];
    if (typeof patch !== "string") return [];
    return patchFiles(patch).map((f) => ({ cwd, tool_name: f.tool, tool_input: { file_path: cwd && !isAbsolute7(f.path) ? join43(cwd, f.path) : f.path } }));
  }
  if (typeof name === "string" && SHELL_TOOLS2.has(name)) {
    const command = commandOf(input);
    const shell = process.platform === "win32" ? "PowerShell" : "Bash";
    return command ? [{ cwd, tool_name: shell, tool_input: { command } }] : [];
  }
  return [];
}
var codexAdapter = {
  harness: "codex",
  toGuardInputs: guardInputs,
  // Codex reads Claude Code's PreToolUse deny form as it is.
  toGuardOutput: (guardOutput) => guardOutput,
  // On codex-cli 0.162.0 a hook that exits 1 or 2, times out or prints non-JSON lets the call through (the Codex spike):
  // only a deny on stdout blocks, so a refusal is always one, with exit 0.
  refusal: (message2) => ({ code: 0, stdout: claudeDeny(message2.trim()), stderr: "" }),
  toHookInput: (raw2) => ({ cwd: record2(raw2)["cwd"] }),
  // UserPromptSubmit's plain stdout becomes context, as in Claude Code.
  toHookOutput: (text) => text,
  toDocsInputs(raw2) {
    let parsed;
    try {
      parsed = JSON.parse(raw2);
    } catch {
      return [];
    }
    return guardInputs(parsed).filter((i) => i.tool_name === "Write" || i.tool_name === "Edit").map((i) => JSON.stringify(i));
  }
};

// hooks/adapters/index.ts
var ADAPTERS = { "claude-code": claudeCodeAdapter, codex: codexAdapter, antigravity: antigravityAdapter };
function adapterFor(h) {
  const a = ADAPTERS[h];
  if (!a) throw new Error(`nexus has no hook adapter for ${h}`);
  return a;
}

// scripts/docs-check.ts
var DOCS_CHECK_USAGE = "Usage: node docs-check.mjs [root] [--file <path>] [--stale] [--json]   |   node docs-check.mjs --hook";
var OPTIONS = { file: { type: "string" }, stale: { type: "boolean" }, json: { type: "boolean" }, hook: { type: "boolean" } };
var parse2 = (argv) => parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true });
async function runDocsCheck(argv, io) {
  let parsed;
  try {
    parsed = parse2(argv);
  } catch (e) {
    io.err(`${e.message}
${DOCS_CHECK_USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.hook) {
    try {
      const replies = adapterFor(currentHarness()).toDocsInputs(await io.readStdin()).map((raw2) => runDocsHook(raw2));
      const reply = replies.find((r) => r) ?? "";
      if (reply) io.out(reply);
    } catch (e) {
      io.err(`nexus docs-check hook: ${e.message.split("\n")[0] ?? ""}`);
    }
    return 0;
  }
  const given = positionals[0];
  const root = given ? resolve15(io.cwd, given) : findVaultRoot(io.cwd) ?? io.cwd;
  const opts = {};
  if (values.file !== void 0) {
    const fromCwd = resolve15(io.cwd, values.file);
    const file = given && !existsSync37(fromCwd) ? resolve15(root, values.file) : fromCwd;
    const inDocs = relative10(join44(root, "docs"), file);
    if (!existsSync37(file) || !file.toLowerCase().endsWith(".md") || inDocs.startsWith("..") || isAbsolute8(inDocs)) {
      io.err(`nexus docs check: --file ${values.file} isn't a note in ${join44(root, "docs")}`);
      return 2;
    }
    opts.file = file;
  }
  if (values.stale) opts.stale = true;
  const report = checkVault(root, opts);
  if (values.json) io.out(JSON.stringify(report));
  else for (const line3 of formatReport(report)) io.out(line3);
  return exitCode(report);
}

// scripts/commands.ts
var COMMANDS = [
  {
    usage: "builds",
    summary: "list this checkout's builds: phase, stage, active or finished, branch",
    group: "Builds and phases",
    detail: "Lists every build in the checkout's .build/ folder, one line each, with its current phase, its stage, whether it is still active or finished, and the branch it works on.",
    when: "You want to see what builds a repo holds, or which one is still running.",
    example: "nexus builds"
  },
  {
    usage: "new <name> [--summary <text>] [--branch <name>] [--phase <name>] [--check]",
    summary: "start a build in .build/<name>/ (its first phase); --check only validates",
    group: "Builds and phases",
    detail: "Creates the build folder .build/<name>/ with its first phase at the planning stage, recording the branch it works on (the current one unless you name another). A build name is at most 48 characters, so every gate it opens fits, and a name the repo's record already holds for a decommissioned build is refused, since its decommission would replace that record. --check validates the name and options without creating anything.",
    when: "At the start of a piece of work. /nexus:plan runs it for you when you name a build that doesn't exist yet.",
    example: 'nexus new landing-card --summary "A card for the landing page"'
  },
  {
    usage: "phase start <name> [--branch <b>] [--check]",
    summary: "start the next phase once the current one is in close-out; --check only validates",
    group: "Builds and phases",
    detail: "Opens the build's next phase at the planning stage, recording the branch it works on (the current one unless you name another). The current phase has to be in close-out first; the logs and documents of earlier phases stay where they are.",
    when: "A phase has finished and the same build carries on with more work. /nexus:plan runs it for you on the phase's new build/<build>-<phase> branch.",
    example: "nexus phase start phase-2"
  },
  {
    usage: "phase status [--build <b>]",
    summary: "the current phase's gates, and the /nexus:plan step to resume at",
    group: "Builds and phases",
    detail: "Lists the current phase's five steps, each with its gate and that gate's state (not opened, open, answered or applied, and whether it was approved or sent back), and ends with a Next: line saying exactly what to do: answer a gate, apply one, or continue at a /nexus:plan step. It reads the build and changes nothing.",
    when: "You come back to a build after a break, or a session ended between gates.",
    example: "nexus phase status --build landing-card"
  },
  {
    usage: "stage <planning|plan|build|close-out>",
    summary: "set the build's stage",
    group: "Builds and phases",
    detail: "Moves the current phase to a stage: planning (guardrails, brainstorm and scope), plan (the spec and the implementation plan), build (execution) or close-out (finished). Close-out is refused until you approve the phase's finish gate, and it is one-way: only nexus phase start leaves it. The cockpit and the per-prompt reminder follow the stage.",
    when: "The agent runs it as the phase moves along; you rarely need it yourself.",
    example: "nexus stage build"
  },
  {
    usage: "decommission check <build>",
    summary: "check that a finished build can be decommissioned",
    group: "Builds and phases",
    detail: "Checks that a build can be decommissioned: its last phase closed with the finish gate approved, no other build active, every gate applied, a vault this nexus supports, run from the root of a git repository, a clean tree outside the build folder, no file git ignores inside it (decommission removes the folder) and .claude/rules/nexus/ not ignored by git (the generated rule files land there). It prints the build's base and final commits, whose difference is what the build changed, and writes nothing.",
    when: "At the start of /nexus:decommission.",
    example: "nexus decommission check relay-rebuild"
  },
  {
    usage: "decommission apply <build>",
    summary: "move a finished build into the repo's record, in one commit",
    group: "Builds and phases",
    detail: "Needs the decommission gate applied: a mark-list with a row for every accepted guardrail or, for a build with none, an approve gate the user approved; a rule note for each row you accepted, and the final report drafted in the build, listing its decisions of note (and, where the repo lists components, the ones it touched). It first commits the build folder as it stands, so the gate's answers and the whole record stay in git history. Then, in one commit on the current branch: the build's specs, plans, reports and audits go to docs/superpowers/archive/<build>/, its notes/, .scratch/ and its Superpowers run workspaces are carried to the archive's _carried/ folder (the scratch sources are removed after the commit; a file git still ignores there, or one over 5 MB, stays and is named), its final report to docs/governance/builds/<build>.md as the build's record, its decisions of note to docs/governance/decisions.json and its open issues to docs/governance/issues.json, the vault is upgraded if it is older, rule files and hubs are generated, the vault is checked, and .build/<build>/ is removed. If a step fails, the decommission isn't committed and the build folder stays. If something holds the build folder open once the commit exists, apply says so and leaves the folder for git clean -fd. It never merges, pushes or deletes a branch. Commits use git's identity, or GIT_AUTHOR_* and GIT_COMMITTER_* when set.",
    when: "After the user answers the decommission gate and the agent has written the rule notes. /nexus:decommission runs it.",
    example: "nexus decommission apply relay-rebuild"
  },
  {
    usage: "init [root] [--answers <file>] [--no-plugins] [--check]",
    summary: "set a repo up once: docs/ vault, Obsidian, nexus enabled",
    group: "Repo setup",
    detail: "Sets a repo up with the docs vault standard, once: the registry in docs/_meta/ (with the components and tags from an answers file), the shared Obsidian settings and the pinned plugins and theme, downloaded and checked by hash, and nexus enabled in .claude/settings.json. It only adds to CLAUDE.md, .gitignore, .ignore and the settings file, never changing a line already there. Everything is checked before anything is written, so a conflict or a failed download leaves the repo unchanged. --check prints the plan; --no-plugins skips the downloads.",
    when: "Once, on a new repo, before any other setup. /nexus:init asks the questions and runs it for you.",
    example: "nexus init --answers .nexus/init-answers.json"
  },
  {
    usage: "obsidian install [root] [--check]",
    summary: "download the pinned Obsidian plugins and theme that are missing",
    group: "Repo setup",
    detail: "Downloads the pinned plugin and theme files missing from an initialized vault's docs/.obsidian/, each checked against its pinned hash. A file already there with the pinned hash is left alone; one with other content stops it, and nothing is replaced. --check says what is missing.",
    when: "After nexus init --no-plugins once you are online, or on a clone whose plugin files went missing.",
    example: "nexus obsidian install"
  },
  {
    usage: "docs generate [root] [--check]",
    summary: "write the vault's rules where the agent reads them, and the vault hubs; --check reports drift",
    group: "Repo setup",
    detail: "Writes the vault's generated files: one rule file per active rule note (scoped rules load only on their paths) where the harness reads them (.claude/rules/nexus/ in Claude Code, .agents/rules/nexus-*.md in Antigravity, a section of AGENTS.md's nexus block in Codex), and one hub per component in docs/dev/context/. Each carries a marker naming its source and a hash, so hand edits show. Marked files whose source is gone are removed; a file without a marker stops it. In Codex it warns when AGENTS.md would pass the 32 KiB Codex reads, naming the largest rules, and still writes it. --check writes nothing and exits 1 when anything is missing, stale, edited or orphaned.",
    when: "After setting a repo up, after seeding, at decommission, or when CI says the hubs are behind.",
    example: "nexus docs generate --check"
  },
  {
    usage: "docs upgrade [root] [--check]",
    summary: "add the standard classes a vault lacks and raise its contract",
    group: "Repo setup",
    detail: "Brings a vault set up by an older nexus up to the contract this nexus supports: it copies in each standard class note the vault lacks and sets docs/_meta/contract.md to the supported number. It never changes or removes any other file, so a repo's own classes and edited standard classes stay as they are. It refuses a vault newer than this nexus and, since docs/_meta/ is walled during a build, a repo with an active build; decommission runs it for you inside its commit. --check lists what it would add and writes nothing.",
    when: "docs check warns that the vault follows an older contract, and no build is active.",
    example: "nexus docs upgrade --check"
  },
  {
    usage: "governance list [root] [--json] [--outside]",
    summary: "list the standing instructions an agent loads here, recorded or not",
    group: "Repo setup",
    detail: "Lists the standing instructions an agent can load from the repo, grouped by when it loads: the vault's decisions, active rules and open issues, generated rule files, CLAUDE.md and AGENTS.md files here and in the folders above, hand-written .claude/rules/ files, Claude Code's memory for this repo, and the active build's accepted guardrails. Each line says whether it is in the repo's record. --outside lists only what isn't and says so in the count line; --json prints the inventory as JSON and honours --outside. It also lists CLAUDE.md, CLAUDE.local.md, AGENTS.md and .claude/rules/ files in folders below the repo root, which Claude Code loads when it works there (it skips .git, node_modules, .build, the vault archives and what git ignores, except CLAUDE.local.md). Not listed: output styles, context hooks add, skill listings, --append-system-prompt and the managed claudeMd setting; claudeMdExcludes isn't applied, so an excluded file still shows. Claude Code's /context and /memory are the ground truth for one session.",
    when: "Before proposing a rule or guardrail, to see what already says it; or to find instructions that never made it into the record.",
    example: "nexus governance list --outside"
  },
  {
    usage: "log add <log> <name> --text <t> --status <s> --source <src> [--note <n>] [--quote <q>] [--commit <c>] [--topic <t>]",
    summary: "",
    group: "Logs and guardrails",
    detail: "Adds an entry to one of the build's four logs: decisions, questions, issues or changes. Each entry has a short name, one sentence of text, a status from that log's list, and where it came from. A quote keeps your own words; a commit or a topic ties a change to the work it belongs to.",
    when: "Something worth keeping comes up: a decision, an open question, a problem, or a change made after review.",
    example: 'nexus log add questions card-width --text "Should the card fill the column on phones?" --status exploring --source "chat 11:20"'
  },
  {
    usage: "log status <log> <name> <status>",
    summary: "change an entry's status",
    group: "Logs and guardrails",
    detail: "Moves an existing log entry to another status from its log's list, for example a question from exploring to answered, or an issue from open to closed.",
    when: "An entry's state changes: a question is settled or an issue is dealt with.",
    example: "nexus log status issues focus-ring closed"
  },
  {
    usage: "guardrail propose <name> --text <t> --source <src> --raised-by <user|claude|agent> [--quote <q>] [--note <n>]",
    summary: "",
    group: "Logs and guardrails",
    detail: `Proposes a guardrail: a rule the build has to keep, such as "no new dependencies". A proposal does nothing until you accept it at a gate; after that it is in force, shown in the cockpit's guardrails log and listed for the agent by guardrail list --accepted.`,
    when: "You or the agent want a rule written down for the rest of the build.",
    example: 'nexus guardrail propose no-new-deps --text "Add no new runtime dependencies" --source "chat 09:40" --raised-by user'
  },
  {
    usage: "guardrail withdraw <name>",
    summary: "take back a proposal",
    group: "Logs and guardrails",
    detail: "Takes back a guardrail that is proposed, or one the user declined. An accepted guardrail can't be withdrawn; changing one goes through a gate.",
    when: "A proposal turns out to be wrong or unneeded before anyone has accepted it.",
    example: "nexus guardrail withdraw no-new-deps"
  },
  {
    usage: "guardrail list [--accepted]",
    summary: "guardrails and their state, which comes from gate answers",
    group: "Logs and guardrails",
    detail: "Lists the build's guardrails with their state: proposed, accepted, declined or withdrawn. The state comes from your gate answers, so it can't be set by hand. --accepted shows only the rules in force.",
    when: "You want to check which rules the build is holding to.",
    example: "nexus guardrail list --accepted"
  },
  {
    usage: "gate open <request.json>",
    summary: "validate a gate request and open it",
    group: "Gates",
    detail: "Checks a gate request (the question, its kind, its options or rows) and opens it in the build's gates/ folder, where the cockpit shows it for you to answer. A request that doesn't validate is refused with the reasons.",
    when: "The agent runs it whenever it needs a decision from you; you answer in the cockpit.",
    example: "nexus gate open scope-phase-1.request.json"
  },
  {
    usage: "gate apply <gate>",
    summary: "fold the user's answers into the logs and mark them read",
    group: "Gates",
    detail: "Reads the answers you gave in the cockpit and records them: rows go to the decision log or open questions, a concept pick becomes a decision, an approval is logged. A guardrail gate's answers file is its record, and a decommission gate logs one entry listing its marks. It prints what changed and, for a concept round, whether its topic is settled or the Next: round to open.",
    when: "The agent runs it after you answer a gate; you rarely need it yourself.",
    example: "nexus gate apply scope-phase-1"
  },
  {
    usage: "review open <request.json>",
    summary: "open a review of listed instructions in the Repo view",
    group: "Gates",
    detail: "Opens a review in .nexus/reviews/: each row names one item the Repo view lists (a memory, a rule file, a CLAUDE.md), by its id and location, and the cockpit shows Keep, Adjust and Remove on that item's card. It works with or without a build; the folder is ignored by git, since a review can name personal memory.",
    when: "You want to tidy memory or rule files: the agent opens the review, you mark it in the Repo view, the agent makes each change.",
    example: "nexus review open tidy-memory.json"
  },
  {
    usage: "review apply <name>",
    summary: "mark a review applied once its changes are made",
    group: "Gates",
    detail: "Prints how many rows were kept, adjusted and removed, then each Adjust or Remove row with its file and note, and marks the review applied, which closes the permits it opened during a build. The agent runs it after making each change: Adjust follows its row note, Remove deletes the file.",
    when: "The agent runs it after making the changes you marked.",
    example: "nexus review apply tidy-memory"
  },
  {
    usage: "review list",
    summary: "list this repo's reviews and their state",
    group: "Gates",
    detail: "Lists each review in .nexus/reviews/ with its state (waiting, answered or applied) and title.",
    when: "You want to see which reviews are open or waiting for the agent.",
    example: "nexus review list"
  },
  {
    usage: "check",
    summary: "validate every file in the build",
    group: "Diagnostics",
    detail: "Reads every file in the build folder against its schema and prints each problem with the file it is in. It exits with an error when anything is wrong, so it works in scripts too.",
    when: "The cockpit shows a problem banner, or after editing build files by hand.",
    example: "nexus check"
  },
  {
    usage: "ledger import <progress.md>",
    summary: "add a run's rulings and minors to the logs and keep its task record",
    group: "Plans and ledgers",
    detail: "Reads the progress ledger an execution run keeps and adds its rulings to the decision log and its deferred minors to the issues log, skipping any already there. It also keeps the run's task record, so the Plan section shows which tasks finished.",
    when: "At the end of an execution run, before the finish gate.",
    example: "nexus ledger import .superpowers/sdd/2026-10-06-card-plan/progress.md"
  },
  {
    usage: "plan [--phase <name>]",
    summary: "the phase's plan: each task by title, with its progress",
    group: "Plans and ledgers",
    detail: "Prints the approved implementation plan for the current phase (or the one you name): each task by title, and whether it is pending, in progress or done.",
    when: "You want the plan's progress in the terminal rather than the cockpit.",
    example: "nexus plan --phase phase-1"
  },
  {
    usage: "plan index <gate>",
    summary: "index the tasks of a plan gate approved before nexus tracked them",
    group: "Plans and ledgers",
    detail: "Reads the plan an approved plan gate points to and records its tasks, so the Plan section can track them. Plans approved now are indexed when the gate is applied; this is for older ones.",
    when: "A build's plan was approved before nexus tracked plans, and the Plan section is empty.",
    example: "nexus plan index plan-phase-1"
  },
  {
    usage: "doctor guard",
    summary: "check that the wall's guard bundle loads",
    group: "Diagnostics",
    detail: "First names the harness this copy of nexus was built for and how far its wall holds there. Then loads the guard the wall runs and runs the hook entry once, and says whether each works and, if not, why. In Claude Code, when the guard can't run, writes are refused in repos with a build in progress, so this is the first thing to check.",
    when: "Writes are refused with a message that the guard couldn't run, or after updating the plugin.",
    example: "nexus doctor guard"
  },
  {
    usage: "doctor superpowers [--path <dir>]",
    summary: "check the Superpowers anchors nexus relies on",
    group: "Diagnostics",
    detail: "Checks that the installed Superpowers skills still contain each line nexus depends on, and names any that moved and what that breaks. Supported: 6.4.1, 7.0.0, 7.0.1 and 7.0.2. With several installed, only the newest is checked, since that is the one the harness loads. --path points at a Superpowers folder other than the installed one.",
    when: "After every Superpowers update.",
    example: "nexus doctor superpowers"
  },
  {
    usage: "doctor docs",
    summary: "check the docs vault machinery: bundle, hook, registry",
    group: "Diagnostics",
    detail: "Checks that the docs-check bundle runs, that the PostToolUse hook is registered to run it after each write, and that the repo's docs/_meta/ registry reads, with its class count and contract. It checks the machinery, not the notes: docs check does that.",
    when: "After installing or updating the plugin, or when the vault hook stops reporting.",
    example: "nexus doctor docs"
  },
  {
    usage: "docs check [root] [--file <p>] [--stale] [--json]",
    summary: "check the docs/ vault against its registry",
    group: "Diagnostics",
    detail: "Checks every note in the repo's docs/ vault against the class notes in docs/_meta/classes/: where it sits, its status, source, component, tags and links. Blocking findings exit 1; warnings never fail. --file reports one note (judged against the whole vault), --stale compares thing notes with their source's git history, and --json prints the report for CI. Outside a vault it checks nothing and exits 0.",
    when: "Before committing documentation, on main, in CI, or when the hook reports a finding you want to see in full.",
    example: "nexus docs check --stale"
  },
  {
    usage: "docs touched [root] [--since <ref>] [--json]",
    summary: "list the vault notes whose code changed, and the changes no note covers",
    group: "Diagnostics",
    detail: "Compares the repo with a starting commit (committed and uncommitted changes, untracked files included, leaving out docs/ and .build/) and lists each thing note whose source covers a changed path, with the paths and how each changed (A, M or D), then the changed paths no note covers. It starts from --since, or else the last commit to the change stream (docs/governance/change/), or else the commit that set the vault up. It reads git and the vault and writes nothing.",
    when: "Before recording work done outside a build in the vault; /nexus:adhoc runs it for you.",
    example: "nexus docs touched --since main~5"
  },
  {
    usage: "docs audit [root] [--json]",
    summary: "lay the vault against the repo: drift, coverage, open issues, rules",
    group: "Diagnostics",
    detail: "Lists each thing note with its source (present, gone, or not a path in the repo), its last commit and the commits to its source since then, and whether the source has uncommitted changes; the files no note covers (tracked and untracked, leaving out docs/ and .build/), a folder none of whose files is covered as one entry; the open issues in docs/governance/issues.json and the issue notes, with the commits since each and the paths its text names; the active rules, and how many files a scoped rule's paths match; unresolved links and generated drift. It reads git and the vault and writes nothing: whether a note still says what its code does, an issue is fixed or the code follows a rule is for the reviewer that reads it.",
    when: "As a routine review of the vault; /nexus:audit runs it, then reviews each component and reports.",
    example: "nexus docs audit --json"
  },
  {
    usage: "serve [--port <n>] [--open] [--cockpit <dir>]",
    summary: "start the cockpit (127.0.0.1, default port 4410)",
    group: "Serving and hooks",
    detail: "Starts the cockpit server on this machine only, at http://127.0.0.1:4410/ unless you pick a port, and prints its address and the concept-page address. --open opens it in your browser; --cockpit serves a cockpit build from another folder, for developing nexus. It keeps running until you stop it.",
    when: "Whenever you want the cockpit open; /nexus:plan starts it for you.",
    example: "nexus serve --open"
  },
  {
    usage: "hook",
    summary: "UserPromptSubmit hook (reads the hook JSON on stdin)",
    group: "Serving and hooks",
    detail: "The per-prompt hook. The harness runs it before each of your prompts reaches the agent, and it adds the active build's state: its phase and stage, how many guardrails are accepted, and any gates you've answered. With or without a build, it also names each review you've answered that the agent hasn't applied. It never blocks a prompt.",
    when: "Never by hand: the plugin registers it.",
    example: "nexus hook < hook-input.json"
  },
  {
    usage: "guard",
    summary: "PreToolUse hook: the wall (reads the hook JSON on stdin)",
    group: "Serving and hooks",
    detail: "The wall. The harness runs it before each of the agent's writes and shell commands, and it refuses writes to protected files while a build is active: standing rules (CLAUDE.md, AGENTS.md, settings, rules, memory, the nexus config, the docs vault registry in docs/_meta/), the build's record (gate and review answers, build.json, plan.json, opened concept pages, docs/superpowers) and the repo's permanent record that decommission writes (docs/governance/decisions.json, issues.json and builds/). A permit you approve lets through one change to a standing rule; neither record ever takes one.",
    when: "Never by hand: the plugin registers it, through a small loader. Use doctor guard to check it.",
    example: "nexus guard < hook-input.json"
  }
];
function commandName(c) {
  const words = c.usage.split(" ");
  const first = words.findIndex((w) => /^[<[]|^--/.test(w));
  return (first === -1 ? words : words.slice(0, first)).join(" ");
}
function usageLine(c) {
  if (!c.summary) return `  ${c.usage}`;
  return c.usage.length <= 50 ? `  ${c.usage.padEnd(51)}${c.summary}` : `  ${c.usage}   ${c.summary}`;
}

// server/server.ts
import { randomBytes as randomBytes2 } from "node:crypto";
import { closeSync as closeSync3, createReadStream as createReadStream2, existsSync as existsSync40, readFileSync as readFileSync25, realpathSync as realpathSync8, statSync as statSync17 } from "node:fs";
import { createServer } from "node:http";
import { extname as extname2, join as join47, posix as posix5, resolve as resolve17, sep as sep9 } from "node:path";

// core/views/read.ts
import { closeSync, existsSync as existsSync38, fstatSync, openSync, readdirSync as readdirSync29, readSync, realpathSync as realpathSync6, statSync as statSync15 } from "node:fs";
import { dirname as dirname18, extname, join as join45, relative as relative11, resolve as resolve16, sep as sep8 } from "node:path";

// core/views/data.ts
var ParseError = class extends Error {
  constructor(message2) {
    super(message2);
    this.name = "ParseError";
  }
};
var MAX_ROWS = 1e4;
var DATA_CAP = 5 * 1024 * 1024;
function parseCsv(text) {
  const s = text.replace(/^\uFEFF/, "");
  const records = [];
  let fields = [];
  let field = "";
  let quoted = false;
  let line3 = 1;
  let start = 1;
  let i = 0;
  const endRecord = () => {
    fields.push(field);
    if (!(fields.length === 1 && fields[0] === "")) records.push({ line: start, fields });
    fields = [];
    field = "";
  };
  while (i < s.length) {
    const c = s[i] ?? "";
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        field += '"';
        i += 2;
        continue;
      }
      if (c === '"') quoted = false;
      else {
        if (c === "\n" || c === "\r" && s[i + 1] !== "\n") line3++;
        field += c;
      }
      i++;
      continue;
    }
    if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      fields.push(field);
      field = "";
    } else if (c === "\r" && s[i + 1] === "\n") {
      i++;
      continue;
    } else if (c === "\n" || c === "\r") {
      endRecord();
      line3++;
      start = line3;
    } else field += c;
    i++;
  }
  if (quoted) throw new ParseError(`line ${start} opens a quote that never closes`);
  if (field !== "" || fields.length > 0) endRecord();
  const [header, ...rest] = records;
  if (!header) return { columns: [], rows: [] };
  for (const r of rest) {
    if (r.fields.length !== header.fields.length) {
      const n = r.fields.length;
      throw new ParseError(`line ${r.line} has ${n} field${n === 1 ? "" : "s"}; the header has ${header.fields.length}`);
    }
  }
  return { columns: header.fields, rows: rest.map((r) => r.fields) };
}
var DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
var isNumber = (v) => DECIMAL.test(v.trim()) && Number.isFinite(Number(v.trim()));
function toTable(columns, raw2) {
  const flags = columns.map((_, c) => {
    const values = raw2.map((r) => r[c]).filter((v) => v !== null && v !== void 0 && v.trim() !== "");
    return values.length > 0 && values.every((v) => isNumber(v) && !/^[+-]?0\d/.test(v.trim()));
  });
  const numeric = columns.filter((_, c) => flags[c]);
  const rows = raw2.slice(0, MAX_ROWS).map(
    (r) => columns.map((_, c) => {
      const v = r[c] ?? null;
      if (v === null || v.trim() === "") return null;
      if (!flags[c]) return v;
      const n = Number(v.trim());
      return n === 0 ? 0 : n;
    })
  );
  return { kind: "table", columns, numeric, rows, total: raw2.length };
}
function tableFromCsv(text) {
  const { columns, rows } = parseCsv(text);
  return toTable(columns, rows);
}
var isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function tableFromJson(text) {
  let value;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (e) {
    throw new ParseError(`the JSON can't be read: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!Array.isArray(value)) throw new ParseError("the JSON is not a list of rows: expected [ { ... }, ... ]");
  const columns = [];
  value.forEach((row, i) => {
    if (!isPlainObject(row)) throw new ParseError(`row ${i + 1} is not an object`);
    if (i < 100) {
      for (const k of Object.keys(row)) if (!columns.includes(k)) columns.push(k);
    }
  });
  const text_ = (v) => v === null || v === void 0 ? null : typeof v === "object" ? JSON.stringify(v) : String(v);
  return toTable(columns, value.map((row) => columns.map((k) => text_(row[k]))));
}
function tableFromText(path, text) {
  const ext = (/\.[^./\\]+$/.exec(path)?.[0] ?? "").toLowerCase();
  if (ext === ".csv") return tableFromCsv(text);
  if (ext === ".json") return tableFromJson(text);
  throw new ParseError(`a table reads .csv or .json, not ${ext || "a file with no extension"}`);
}

// core/views/read.ts
var IMAGE_CAP = 10 * 1024 * 1024;
var IMAGE_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml"
};
var posix4 = (p) => p.replace(/\\/g, "/");
var extOf = (f) => extname(f).toLowerCase();
var isImage = (f) => Object.hasOwn(IMAGE_TYPES, extOf(f));
var Refused = class extends Error {
};
var repoOf = (root) => ({ root, real: realpathSync6.native(root) });
var NO_TOP = [];
var NO_TOP_DATA = ["docs"];
function guardLinks(from, path, shown, view, drive) {
  const r = linkRefusal(from, path, drive);
  if (r === null) return;
  if (r.why === "too-many") throw new Refused(`view "${view}": ${shown} leads through too many links; not read`);
  if (r.why === "unchecked") throw new Refused(`view "${view}": ${shown} can't be checked for links (${r.code}); not read`);
  throw new Refused(`view "${view}": ${shown} leads outside the repo; not read`);
}
function inRepo(repo, abs, view, noTop = NO_TOP) {
  const full = resolve16(abs);
  const textInside = isInside(resolve16(repo.root), full);
  const shown = posix4(textInside ? relative11(repo.root, full) : abs);
  if (!textInside) throw new Refused(`view "${view}": ${shown} leads outside the repo; not read`);
  guardLinks(resolve16(repo.root), full, shown, view, driveOf(resolve16(repo.root)));
  if (!existsSync38(full)) return null;
  const real = realpathSync6.native(full);
  if (!isInside(repo.real, real)) throw new Refused(`view "${view}": ${shown} leads outside the repo; not read`);
  const hit = relative11(repo.real, real).split(sep8).find((seg, i) => fold(seg) === ".git" || i === 0 && noTop.some((b) => fold(b) === fold(seg)));
  if (hit !== void 0) throw new Refused(`view "${view}": ${shown} reaches ${hit}, which views don't read; not read`);
  return real;
}
function targetIn(repo, abs, view) {
  try {
    const f = inRepo(repo, abs, view);
    const st = f === null ? null : statSync15(f);
    return f !== null && st?.isFile() ? { file: f, stamp: `${st.size}-${st.mtimeMs}` } : { missing: true };
  } catch (e) {
    if (e instanceof Refused) return { refused: true };
    throw e;
  }
}
function registryViews(root) {
  const docs = join45(root, "docs");
  const refused = linkRefusal(root, join45(docs, META, "classes"));
  if (refused !== null) return { views: /* @__PURE__ */ new Map(), problems: [`docs: ${refusalText(refused)}`] };
  if (!isVault(docs)) return { views: /* @__PURE__ */ new Map(), problems: [] };
  const { registry, findings } = readRegistry(docs);
  return { views: registry.views, problems: findings.filter((f) => f.rule === "view-invalid" || f.rule === "view-file-name").map((f) => `${f.file}: ${f.message}`) };
}
function listViews(root) {
  const { views, problems } = registryViews(root);
  return { views: [...views.values()].map((v) => ({ name: v.name, title: v.title, type: v.type, description: v.description, file: v.file })), problems };
}
function readBounded(fd, cap) {
  const chunks = [];
  let total = 0;
  while (total <= cap) {
    const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, cap + 1 - total));
    const n = readSync(fd, chunk, 0, chunk.length, null);
    if (n === 0) break;
    chunks.push(chunk.subarray(0, n));
    total += n;
  }
  return Buffer.concat(chunks);
}
function readCapped(file, rel, cap) {
  const over = `${rel} is larger than ${cap / 1024 / 1024} MB; not read`;
  const fd = openSync(file, "r");
  try {
    const st = fstatSync(fd);
    if (!st.isFile()) throw new Refused(`${rel} isn't a regular file; not read`);
    if (st.size > cap) throw new Refused(over);
    const buf = readBounded(fd, cap);
    if (buf.length > cap) throw new Refused(over);
    return buf.toString("utf8");
  } finally {
    closeSync(fd);
  }
}
function dataPath(repo, def) {
  const real = inRepo(repo, resolve16(repo.root, def.data), def.name, NO_TOP_DATA);
  if (real === null) return null;
  const st = statSync15(real);
  if (st.isFile()) return real;
  if (st.isDirectory()) {
    if (def.type === "gallery") return real;
    throw new Refused(`${def.data} is a folder, not a file; not read`);
  }
  throw new Refused(`${def.data} isn't a regular file; not read`);
}
var numbered = /* @__PURE__ */ new Map();
function listKey(repo, def) {
  const real = dataPath(repo, def);
  if (real === null) return null;
  const st = statSync15(real);
  return st.isDirectory() ? `${def.type}|${def.data}|${readdirSync29(real).sort().join("/")}` : `${def.type}|${def.data}|${st.size}-${st.mtimeMs}`;
}
function remember(repo, def, key, images) {
  if (key === null) return;
  if (numbered.size >= 64) numbered.clear();
  numbered.set(`${fold(repo.real)}\0${def.name}`, { key, images });
}
function viewImages(repo, def) {
  const out = [];
  const refused = [];
  const real = dataPath(repo, def);
  if (real === null) return { images: out, refused };
  if (def.type === "gallery" && statSync15(real).isDirectory()) {
    const names = readdirSync29(real, { withFileTypes: true }).filter((e) => (e.isFile() || e.isSymbolicLink()) && isImage(e.name)).map((e) => e.name).sort((a, b) => a.localeCompare(b));
    for (const name of names) {
      const t = targetIn(repo, join45(real, name), def.name);
      if ("file" in t) out.push({ file: t.file, caption: "", stamp: t.stamp, name });
      else if ("refused" in t) refused.push(name);
    }
  } else if (def.type === "gallery") {
    let list2;
    try {
      list2 = JSON.parse(readCapped(real, def.data, DATA_CAP));
    } catch (e) {
      if (e instanceof SyntaxError) throw new ParseError(`not valid JSON (${e.message})`);
      throw e;
    }
    if (!Array.isArray(list2)) throw new ParseError('a gallery list is [ { "file": "...", "caption": "..." }, ... ]');
    for (const item of list2) {
      const r = item !== null && typeof item === "object" ? item : {};
      if (typeof r["file"] !== "string" || !isImage(r["file"])) continue;
      const t = targetIn(repo, resolve16(dirname18(real), r["file"]), def.name);
      if ("file" in t && isImage(t.file)) out.push({ file: t.file, caption: typeof r["caption"] === "string" ? r["caption"] : "", stamp: t.stamp });
      else if ("refused" in t && !refused.includes(r["file"])) refused.push(r["file"]);
    }
  }
  return { images: out, refused };
}
var withRefused = (refused) => refused.length > 0 ? { refused } : {};
function viewData(repo, def) {
  const real = dataPath(repo, def);
  if (real === null) throw new Refused(`${def.data} doesn't exist yet`);
  if (def.type === "table" || def.type === "chart") return tableFromText(def.data, readCapped(real, def.data, DATA_CAP));
  if (def.type === "markdown") return { kind: "markdown", text: readCapped(real, def.data, DATA_CAP) };
  const key = listKey(repo, def);
  const { images, refused } = viewImages(repo, def);
  remember(repo, def, key, images);
  const listed = images.map((img, index) => ({ index, name: img.name ?? img.file.split(/[\\/]/).pop() ?? "", caption: img.caption, stamp: img.stamp }));
  return { kind: "gallery", images: listed, ...withRefused(refused) };
}
function readView(root, name) {
  const def = registryViews(root).views.get(name);
  if (!def) throw new NexusError(`No view named "${name}"`, 404);
  try {
    return { view: def, data: viewData(repoOf(root), def), error: null };
  } catch (e) {
    if (e instanceof Refused) return { view: def, data: null, error: e.message };
    if (e instanceof ParseError) return { view: def, data: null, error: `${def.data}: ${e.message}` };
    const code = fsCode(e);
    if (code !== null) return { view: def, data: null, error: `${def.data} can't be read: ${code}` };
    throw e;
  }
}
function readViewFile(root, name, n) {
  const def = registryViews(root).views.get(name);
  if (!def) throw new NexusError(`No view named "${name}"`, 404);
  let file = null;
  try {
    const repo = repoOf(root);
    const key = listKey(repo, def);
    const hit = numbered.get(`${fold(repo.real)}\0${def.name}`);
    let images;
    if (key !== null && hit?.key === key) images = hit.images;
    else {
      images = viewImages(repo, def).images;
      remember(repo, def, key, images);
    }
    const img = Number.isInteger(n) ? images[n] : void 0;
    const now = img === void 0 ? null : targetIn({ root: repo.real, real: repo.real }, img.file, def.name);
    if (now !== null && "file" in now) file = now.file;
  } catch (e) {
    if (!(e instanceof Refused || e instanceof ParseError || fsCode(e) !== null)) throw e;
  }
  if (file === null) throw new NexusError("No file at that position in this view", 404);
  let fd;
  try {
    fd = openSync(file, "r");
  } catch (e) {
    if (fsCode(e) === null) throw e;
    throw new NexusError("No file at that position in this view", 404);
  }
  try {
    const st = fstatSync(fd);
    if (!st.isFile()) throw new NexusError("No file at that position in this view", 404);
    if (st.size > IMAGE_CAP) throw new NexusError("That image is larger than 10 MB; not served", 413);
    return { fd, size: st.size, type: IMAGE_TYPES[extOf(file)] ?? "application/octet-stream" };
  } catch (e) {
    closeSync(fd);
    if (e instanceof NexusError) throw e;
    if (fsCode(e) === null) throw e;
    throw new NexusError("No file at that position in this view", 404);
  }
}
function viewSignature(root) {
  let repo = null;
  try {
    repo = repoOf(root);
  } catch {
    repo = null;
  }
  const stat = (p) => {
    try {
      const s = statSync15(p);
      if (!s.isDirectory()) return `${s.size}-${s.mtimeMs}`;
      return readdirSync29(p, { withFileTypes: true }).map((d) => {
        if (!isImage(d.name) || !(d.isFile() || d.isSymbolicLink())) return d.name;
        if (d.isSymbolicLink()) {
          const t = repo === null ? null : targetIn(repo, join45(p, d.name), "signature");
          return `${d.name}:${t !== null && "file" in t ? t.stamp : "-"}`;
        }
        try {
          const f = statSync15(join45(p, d.name));
          return `${d.name}:${f.size}-${f.mtimeMs}`;
        } catch {
          return `${d.name}:-`;
        }
      }).sort().join(",");
    } catch {
      return "-";
    }
  };
  const dataSig = (v) => {
    try {
      const real = repo === null ? null : inRepo(repo, resolve16(root, v.data), v.name, NO_TOP_DATA);
      return real === null ? "-" : stat(real);
    } catch {
      return "-";
    }
  };
  return [...registryViews(root).views.values()].map((v) => `${v.file}|${stat(join45(root, v.file))}|${dataSig(v)}`).join("\n");
}

// server/fd-stream.ts
import { closeSync as closeSync2, createReadStream } from "node:fs";
function pipeFd(res, fd, size, headers) {
  try {
    res.writeHead(200, headers);
  } catch (e) {
    closeSync2(fd);
    throw e;
  }
  const stream = createReadStream("", { fd, start: 0, end: Math.max(0, size - 1), autoClose: true });
  let sent = 0;
  stream.on("data", (c) => {
    sent += c.length;
  });
  stream.on("end", () => {
    if (sent < size) res.destroy();
  });
  stream.on("error", () => res.destroy());
  res.on("close", () => {
    if (!res.writableFinished) stream.destroy();
  });
  stream.pipe(res);
}

// server/events.ts
import { existsSync as existsSync39, readdirSync as readdirSync30, realpathSync as realpathSync7, statSync as statSync16, watch } from "node:fs";
import { join as join46 } from "node:path";
function watchBuilds(root, onChange, opts = {}) {
  const dir = join46(root, BUILD_DIR);
  const debounceMs = opts.debounceMs ?? 120;
  const pending = /* @__PURE__ */ new Map();
  let stopped2 = false;
  const fire = (build) => {
    if (stopped2) return;
    const key = build ?? "";
    clearTimeout(pending.get(key));
    pending.set(
      key,
      setTimeout(() => {
        pending.delete(key);
        if (!stopped2) onChange(build);
      }, debounceMs)
    );
  };
  let watcher = null;
  let poll = null;
  const startPolling = () => {
    let last = signature(root, dir);
    poll = setInterval(() => {
      const next = signature(root, dir);
      if (next !== last) {
        last = next;
        fire(null);
      }
    }, opts.pollMs ?? 1500);
  };
  const disarm = () => {
    watcher?.close();
    watcher = null;
    if (poll) clearInterval(poll);
    poll = null;
  };
  const arm = () => {
    try {
      if (linkRefusal(root, dir) !== null) return;
      if (opts.forcePolling || !existsSync39(dir)) throw new Error("polling");
      watcher = watch(dir, { recursive: true }, (_event, filename) => {
        const f = filename ? String(filename) : "";
        if (f.endsWith(".tmp")) return;
        const first = f.split(/[\\/]/)[0] ?? "";
        if (first.startsWith(".")) return;
        fire(first || null);
      });
      watcher.on("error", () => {
        watcher?.close();
        watcher = null;
        if (!stopped2 && !poll) startPolling();
      });
    } catch {
      if (!poll) startPolling();
    }
  };
  let id = identity(root, dir);
  let ledgers = ledgerSignature(root);
  let rules = rulesSignature(root);
  arm();
  const check = setInterval(() => {
    if (stopped2) return;
    const nextLedgers = ledgerSignature(root);
    const nextRules = rulesSignature(root);
    if (nextLedgers !== ledgers || nextRules !== rules) {
      ledgers = nextLedgers;
      rules = nextRules;
      fire(null);
    }
    const next = identity(root, dir);
    if (next === id) return;
    id = next;
    disarm();
    arm();
    fire(null);
  }, opts.identityMs ?? 2e3);
  return () => {
    stopped2 = true;
    clearInterval(check);
    disarm();
    for (const t of pending.values()) clearTimeout(t);
    pending.clear();
  };
}
function rulesSignature(root) {
  try {
    return [revisionOf(join46(root, CONFIG_FILE)) ?? "", ...ruleFiles(root).rules.map((r) => r.revision ?? "")].join("|");
  } catch {
    return "";
  }
}
function identity(root, dir) {
  if (linkRefusal(root, dir) !== null) return "";
  try {
    const s = statSync16(dir);
    return `${s.ino}:${s.birthtimeMs}`;
  } catch {
    return "";
  }
}
function isDir2(p) {
  try {
    return statSync16(p).isDirectory();
  } catch {
    return false;
  }
}
function ledgerSignature(root) {
  const base = join46(root, ...LEDGER_DIR);
  let names;
  if (linkRefusal(root, base) !== null) return "";
  try {
    names = readdirSync30(base, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink() && linkRefusal(root, join46(base, d.name)) === null).map((d) => d.name);
  } catch {
    return "";
  }
  return names.map((name) => {
    try {
      const s = statSync16(join46(base, name, "progress.md"));
      return `${name}:${s.mtimeMs}:${s.size}${markerSignature(join46(base, name, "plan-path"))}`;
    } catch {
      return "";
    }
  }).filter(Boolean).sort().join("|");
}
function markerSignature(file) {
  try {
    const s = statSync16(file);
    return `:${s.mtimeMs}:${s.size}`;
  } catch {
    return "";
  }
}
function signature(root, dir) {
  if (linkRefusal(root, dir) !== null || !existsSync39(dir)) return "";
  const parts = [];
  const seen = /* @__PURE__ */ new Set();
  const walk = (d) => {
    const real = fold(realpathSync7.native(d));
    if (seen.has(real)) return;
    seen.add(real);
    for (const e of readdirSync30(d, { withFileTypes: true })) {
      const p = join46(d, e.name);
      if (e.isSymbolicLink() && linkRefusal(root, p) !== null) continue;
      if (e.isDirectory() || e.isSymbolicLink() && isDir2(p)) walk(p);
      else if (!e.name.endsWith(".tmp")) parts.push(`${p}:${statSync16(p).mtimeMs}:${statSync16(p).size}`);
    }
  };
  try {
    walk(dir);
  } catch (e) {
    if (fsCode(e) === null) throw e;
    return `error:${Date.now()}`;
  }
  return parts.sort().join("|");
}
function reviewSignature(root) {
  const dir = reviewsDir(root);
  if (linkRefusal(root, dir) !== null) return "-";
  let names;
  try {
    names = readdirSync30(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
  } catch {
    return "";
  }
  return names.map((n) => {
    try {
      const s = statSync16(join46(dir, n));
      return `${n}:${s.size}-${s.mtimeMs}`;
    } catch {
      return `${n}:-`;
    }
  }).join(",");
}
function subfolderSignature(found, problems) {
  const files = found.map((f) => {
    try {
      const s = statSync16(f.file);
      return `${f.file}|${s.size}-${s.mtimeMs}|${f.conditional ?? ""}`;
    } catch {
      return `${f.file}|-`;
    }
  });
  return [...files, ...problems.map((p) => `!${p.location}|${p.message}`)].join("\n");
}
function subfolderCache(root, env, opts = {}) {
  const staleMs = opts.staleMs ?? 5e3;
  const now = opts.now ?? Date.now;
  const run3 = opts.walk ?? ((r, e) => walkSubfolders(r, e));
  let last = null;
  let lastSig = "";
  let at = -Infinity;
  const walk = () => {
    let next;
    try {
      next = run3(root, env);
    } catch (e) {
      next = { found: last?.found ?? [], problems: [{ location: root, message: `the walk below the repo failed: ${e.message}` }] };
    }
    const sig = subfolderSignature(next.found, next.problems);
    const changed = last !== null && sig !== lastSig;
    last = next;
    lastSig = sig;
    at = now();
    return changed;
  };
  return {
    get() {
      if ((last === null || now() - at > staleMs) && walk()) opts.onChange?.();
      return last ?? { found: [], problems: [] };
    },
    walk
  };
}
function watchSubfolders(cache2, onChange, intervalMs = 3e4) {
  const timer = setInterval(() => {
    if (cache2.walk()) onChange();
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
function repoSignature(root, env) {
  return `${inventorySignature(root, env)}
--
${viewSignature(root)}
--
${reviewSignature(root)}`;
}
function watchRepo(root, env, onChange, opts = {}) {
  const pollMs = opts.pollMs ?? 2e3;
  const debounceMs = opts.debounceMs ?? 200;
  const fsCoalesceMs = opts.fsCoalesceMs ?? 100;
  const signature2 = opts.signature ?? repoSignature;
  let last;
  try {
    last = signature2(root, env);
  } catch {
    last = null;
  }
  let timer = null;
  let fsTimer = null;
  let stopped2 = false;
  const check = () => {
    if (stopped2) return;
    let next;
    try {
      next = signature2(root, env);
    } catch {
      return;
    }
    if (last === null) {
      last = next;
      return;
    }
    if (next === last) return;
    last = next;
    if (timer) clearTimeout(timer);
    timer = setTimeout(onChange, debounceMs);
    timer.unref();
  };
  const onFsEvent = () => {
    if (stopped2 || fsTimer) return;
    fsTimer = setTimeout(() => {
      fsTimer = null;
      check();
    }, fsCoalesceMs);
    fsTimer.unref();
  };
  const poll = setInterval(check, pollMs);
  poll.unref();
  const watchers = [];
  for (const dir of [join46(root, "docs"), join46(root, ".claude"), join46(root, ".nexus")]) {
    if (!existsSync39(dir)) continue;
    try {
      const w = watch(dir, { recursive: true }, onFsEvent);
      w.on("error", () => {
      });
      watchers.push(w);
    } catch {
    }
  }
  return () => {
    stopped2 = true;
    clearInterval(poll);
    if (timer) clearTimeout(timer);
    if (fsTimer) clearTimeout(fsTimer);
    for (const w of watchers) w.close();
  };
}

// server/server.ts
var READABLE_AREAS = /* @__PURE__ */ new Set(["documents", "notes", "files", "concepts"]);
var CONCEPT_AREA = /* @__PURE__ */ new Set(["concepts"]);
var TYPES = {
  ".md": "text/markdown; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf"
};
var MAX_BODY = 256 * 1024;
var LOCAL_HOSTS = /* @__PURE__ */ new Set(["127.0.0.1", "localhost", "[::1]"]);
function isLocalHost(host) {
  return !!host && LOCAL_HOSTS.has(host.replace(/:\d+$/, "").toLowerCase());
}
function assertFromCockpit(req, token) {
  const type = (req.headers["content-type"] ?? "").split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") throw new NexusError("Answers must be sent as application/json", 415);
  const origin = req.headers.origin;
  if (origin && origin !== `http://${req.headers.host}`) throw new NexusError("Answers must come from the cockpit itself", 403);
  if (req.headers["x-nexus-token"] !== token) throw new NexusError("Answers must come from the cockpit page", 403);
}
function decodePart(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    throw new NexusError("The address has a malformed escape", 400);
  }
}
function pathParts(pathname) {
  return pathname.split("/").filter(Boolean).map(decodePart);
}
function isInside2(parent, child) {
  return child === parent || child.startsWith(parent.endsWith(sep9) ? parent : parent + sep9);
}
function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-cache" });
  res.end(JSON.stringify(body));
}
function sendError(res, e) {
  const status = e instanceof NexusError ? e.status : 500;
  if (res.headersSent) {
    res.end();
    return;
  }
  sendJson(res, status, { error: e instanceof Error ? e.message : String(e) });
}
function readBody(req) {
  return new Promise((done, fail) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        if (!tooLarge) {
          tooLarge = true;
          chunks.length = 0;
          fail(new NexusError("Request body is too large", 413));
        }
      } else if (!tooLarge) chunks.push(c);
    });
    req.on("end", () => {
      if (tooLarge) return;
      try {
        done(JSON.parse(Buffer.concat(chunks).toString("utf8") || "null"));
      } catch {
        fail(new NexusError("Request body is not valid JSON"));
      }
    });
    req.on("error", fail);
  });
}
var BUILD_FILE_HEADERS = { "content-security-policy": "sandbox allow-scripts allow-popups allow-forms", "x-content-type-options": "nosniff" };
function sendFile(res, file, headers = {}) {
  res.writeHead(200, { "content-type": TYPES[extname2(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-cache", ...headers });
  const stream = createReadStream2(file);
  stream.on("error", () => res.destroy());
  res.on("close", () => {
    if (!res.writableFinished) stream.destroy();
  });
  stream.pipe(res);
}
function serveBuildFile(root, build, segments, res, {
  headers = BUILD_FILE_HEADERS,
  areas = READABLE_AREAS,
  refusal = "That path is not readable from the cockpit"
} = {}) {
  const refuse = () => {
    throw new NexusError(refusal, 403);
  };
  if (segments.some((p) => p === "." || p === ".." || p.includes("/") || p.includes("\\"))) refuse();
  const rel = posix5.normalize(segments.join("/"));
  const area = rel.split("/")[0] ?? "";
  if (rel.startsWith("..") || rel.includes("\\") || rel.includes("/../") || !areas.has(area)) refuse();
  const areaDir = resolve17(buildPath(root, build), area);
  const file = resolve17(buildPath(root, build), rel);
  if (!isInside2(areaDir, file)) refuse();
  if (!existsSync40(file) || !statSync17(file).isFile()) throw new NexusError("File not found", 404);
  const real = realpathSync8(file);
  if (!isInside2(realpathSync8(areaDir), real) || !isInside2(realpathSync8(buildPath(root, build)), real)) refuse();
  sendFile(res, real, headers);
}
var ASSET_HEADERS = { "content-security-policy": "sandbox allow-scripts allow-same-origin allow-forms allow-popups", "x-content-type-options": "nosniff" };
function createAssetServer(root) {
  return createServer((req, res) => {
    try {
      if (!isLocalHost(req.headers.host)) throw new NexusError("This server only answers requests addressed to 127.0.0.1 or localhost", 403);
      if (req.headers["service-worker"] === "script") throw new NexusError("Concept pages cannot register service workers", 403);
      if (req.method !== "GET" && req.method !== "HEAD") throw new NexusError("Concept files are read-only", 405);
      const url = new URL(req.url ?? "/", "http://localhost");
      const [build, area, ...rest] = pathParts(url.pathname);
      if (!build || !area) throw new NexusError("Not found", 404);
      if (area !== "concepts") throw new NexusError("Only concept pages are served here", 403);
      if (rest.length === 0) throw new NexusError("Not found", 404);
      assertReadableName(build, "build name");
      serveBuildFile(root, build, ["concepts", ...rest], res, { headers: ASSET_HEADERS, areas: CONCEPT_AREA, refusal: "That path is not a concept page" });
    } catch (e) {
      sendError(res, e);
    }
  });
}
function sendPage(res, file, token) {
  const html = readFileSync25(file, "utf8");
  const meta = `<meta name="nexus-token" content="${token}">`;
  const body = html.includes("</head>") ? html.replace("</head>", `${meta}
</head>`) : `${meta}
${html}`;
  res.writeHead(200, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "content-security-policy": "frame-ancestors 'none'",
    "x-frame-options": "DENY"
  });
  res.end(body);
}
function serveStatic(cockpitDir, pathname, res, token) {
  const base = resolve17(cockpitDir);
  const rel = posix5.normalize(decodePart(pathname)).replace(/^\/+/, "");
  let file = resolve17(base, rel || "index.html");
  if (!isInside2(base, file) || !existsSync40(file) || statSync17(file).isDirectory()) file = join47(base, "index.html");
  if (!existsSync40(file)) throw new NexusError("The cockpit files are missing; rebuild the plugin with `pnpm build`.", 500);
  if (extname2(file).toLowerCase() === ".html") sendPage(res, file, token);
  else sendFile(res, file, { "content-security-policy": "sandbox", "x-content-type-options": "nosniff" });
}
function createNexusServer(opts) {
  const token = opts.token ?? randomBytes2(16).toString("hex");
  const now = opts.now ?? (() => isoNow());
  const env = opts.inventory ?? inventoryEnv();
  const clients = /* @__PURE__ */ new Set();
  const broadcast = (build) => {
    const message2 = `event: change
data: ${JSON.stringify({ build })}

`;
    for (const c of clients) c.write(message2);
  };
  const stopWatching = opts.watch === false ? () => {
  } : watchBuilds(opts.root, broadcast);
  const repoChanged = () => {
    for (const c of clients) c.write(`event: change
data: ${JSON.stringify({ repo: true })}

`);
  };
  const stopRepo = opts.watch === false ? () => {
  } : watchRepo(opts.root, env, repoChanged);
  const subfolders = subfolderCache(opts.root, env, { onChange: repoChanged, ...opts.subfolderStaleMs === void 0 ? {} : { staleMs: opts.subfolderStaleMs } });
  const stopSubfolders = opts.watch === false ? () => {
  } : watchSubfolders(subfolders, repoChanged);
  const heartbeat = setInterval(() => {
    for (const c of clients) c.write(": keep-alive\n\n");
  }, 25e3);
  heartbeat.unref();
  const handle = async (req, res) => {
    if (!isLocalHost(req.headers.host)) throw new NexusError("This server only answers requests addressed to 127.0.0.1 or localhost", 403);
    const url = new URL(req.url ?? "/", "http://localhost");
    const parts = pathParts(url.pathname);
    if (parts[0] !== "api") return serveStatic(opts.cockpitDir, url.pathname, res, token);
    if (req.method === "GET" && parts.length === 2 && parts[1] === "events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
      res.write(": connected\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    if (req.method === "GET" && parts.length === 2 && parts[1] === "builds") {
      const builds = existsSync40(join47(opts.root, BUILD_DIR)) ? listBuilds(opts.root) : [];
      return sendJson(res, 200, { root: opts.root, builds, assets: opts.assets ?? null });
    }
    if (req.method === "GET" && parts[1] === "rules" && parts.length === 3) {
      if (!/^\d+$/.test(parts[2] ?? "")) throw new NexusError("Not found", 404);
      const text = ruleText(opts.root, Number(parts[2]));
      res.writeHead(200, { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-cache", ...BUILD_FILE_HEADERS });
      res.end(text);
      return;
    }
    if (parts[1] === "reviews") {
      if (parts.length === 2) {
        if (req.method !== "GET" && req.method !== "HEAD") throw new NexusError("Reviews are listed here; answers go to /api/reviews/<name>/answers", 405);
        const problems = [];
        const reviews = listReviews(opts.root, problems);
        return sendJson(res, 200, { reviews, problems });
      }
      if (parts.length === 4 && parts[3] === "answers") {
        if (req.method !== "POST") throw new NexusError("Review answers are only posted", 405);
        const name = parts[2] ?? "";
        assertReadableName(name, "review name");
        assertFromCockpit(req, token);
        const body = await readBody(req);
        return sendJson(res, 201, { ok: true, answers: submitReviewAnswers(opts.root, name, body, now(), env, subfolders.get()) });
      }
      throw new NexusError("Not found", 404);
    }
    if (parts[1] === "repo") {
      if (req.method !== "GET" && req.method !== "HEAD") throw new NexusError("The repo view is read-only", 405);
      if (parts.length === 2) {
        const { views, problems } = listViews(opts.root);
        const walk = subfolders.get();
        const body = { inventory: governanceInventory(opts.root, env, { subfolders: walk.found, subfolderProblems: walk.problems }), views, problems };
        return sendJson(res, 200, body);
      }
      if (parts[2] === "items" && parts.length === 4) {
        if (!/^[0-9a-f]{12}$/.test(parts[3] ?? "")) throw new NexusError("That isn't a standing-instruction id", 404);
        const walk = subfolders.get();
        return sendJson(res, 200, readInventoryItem(opts.root, env, parts[3] ?? "", { subfolders: walk.found, subfolderProblems: walk.problems }));
      }
      if (parts[2] === "views" && parts[3]) {
        const name = parts[3];
        if (parts.length === 4) return sendJson(res, 200, readView(opts.root, name));
        if (parts[4] === "files" && parts.length === 6) {
          if (!/^\d+$/.test(parts[5] ?? "")) throw new NexusError("No file at that position in this view", 404);
          const f = readViewFile(opts.root, name, Number(parts[5]));
          const headers = {
            "content-type": f.type,
            "content-length": f.size,
            "cache-control": "no-cache",
            "content-security-policy": "sandbox",
            "x-content-type-options": "nosniff"
          };
          if (req.method === "HEAD" || f.size === 0) {
            closeSync3(f.fd);
            res.writeHead(200, headers);
            res.end();
            return;
          }
          pipeFd(res, f.fd, f.size, headers);
          return;
        }
      }
      throw new NexusError("Not found", 404);
    }
    if (parts[1] === "builds" && parts[2]) {
      const build = parts[2];
      assertReadableName(build, "build name");
      if (req.method === "GET" && parts.length === 3) return sendJson(res, 200, readSnapshot(opts.root, build));
      if (req.method === "GET" && parts[3] === "files" && parts.length > 4) return serveBuildFile(opts.root, build, parts.slice(4), res);
      if (req.method === "POST" && parts[3] === "gates" && parts[4] && parts[5] === "answers" && parts.length === 6) {
        assertFromCockpit(req, token);
        const body = await readBody(req);
        const answers = submitAnswers(opts.root, build, parts[4], body, now());
        return sendJson(res, 201, { ok: true, answers });
      }
    }
    throw new NexusError("Not found", 404);
  };
  const server = createServer((req, res) => {
    handle(req, res).catch((e) => sendError(res, e));
  });
  const stop = () => {
    stopWatching();
    stopRepo();
    stopSubfolders();
    clearInterval(heartbeat);
    for (const c of clients) c.end();
    clients.clear();
  };
  return { server, stop, token };
}
function canTryNextPort(code) {
  return code === "EADDRINUSE" || code === "EACCES";
}
function closeListener(server) {
  return new Promise((done) => {
    server.close(() => done());
    server.closeAllConnections();
  });
}
async function startServer(opts) {
  const host = opts.host ?? "127.0.0.1";
  const assetServer = createAssetServer(opts.root);
  await new Promise((done, fail) => {
    assetServer.once("error", fail);
    assetServer.listen(0, host, () => {
      assetServer.off("error", fail);
      done();
    });
  });
  const assets = `http://${host}:${assetServer.address().port}/`;
  const { server, stop, token } = createNexusServer({ ...opts, assets });
  const first = opts.port ?? 4410;
  const tries = first === 0 ? 1 : opts.tries ?? 20;
  const giveUp = async () => {
    stop();
    await closeListener(assetServer);
  };
  for (let port = first; port < first + tries; port++) {
    const ok = await new Promise((done, fail) => {
      const onError = (e) => {
        server.off("listening", onListening);
        if (canTryNextPort(e.code)) done(false);
        else fail(e);
      };
      const onListening = () => {
        server.off("error", onError);
        done(true);
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(port, host);
    }).catch(async (e) => {
      await giveUp();
      throw e;
    });
    if (ok) {
      const actual = server.address().port;
      return {
        url: `http://${host}:${actual}/`,
        port: actual,
        assets,
        token,
        close: async () => {
          stop();
          await Promise.all([closeListener(server), closeListener(assetServer)]);
        }
      };
    }
  }
  await giveUp();
  throw new NexusError(`Ports ${first} to ${first + tries - 1} are all in use or reserved; pass --port`, 500);
}

// scripts/cli.ts
var LOG_LINE = ["decisions", "questions", "issues", "changes"].map((l) => `${l} (${LOG_STATUSES[l].join(", ")})`).join(" \xB7 ");
var USAGE = `nexus: a temporary cockpit for one build
Usage: node nexus.mjs <command> [options]

${COMMANDS.map(usageLine).join("\n")}

  --build <name> picks the build when a checkout holds more than one.
  Logs and statuses: ${LOG_LINE}`;
var OPTIONS2 = {
  build: { type: "string" },
  summary: { type: "string" },
  branch: { type: "string" },
  phase: { type: "string" },
  text: { type: "string" },
  status: { type: "string" },
  source: { type: "string" },
  note: { type: "string" },
  quote: { type: "string" },
  "raised-by": { type: "string" },
  accepted: { type: "boolean" },
  check: { type: "boolean" },
  commit: { type: "string" },
  topic: { type: "string" },
  path: { type: "string" },
  port: { type: "string" },
  open: { type: "boolean" },
  cockpit: { type: "string" },
  file: { type: "string" },
  stale: { type: "boolean" },
  since: { type: "string" },
  json: { type: "boolean" },
  answers: { type: "string" },
  "no-plugins": { type: "boolean" },
  outside: { type: "boolean" },
  help: { type: "boolean", short: "h" }
};
async function main(argv, io) {
  let values;
  let positionals;
  try {
    ({ values, positionals } = parseArgs2({ args: argv, options: OPTIONS2, allowPositionals: true, strict: true }));
  } catch (e) {
    io.err(`${e.message}

${USAGE}`);
    return 2;
  }
  if (values.help) {
    io.out(USAGE);
    return 0;
  }
  if (positionals.length === 0) {
    io.out(USAGE);
    return 2;
  }
  try {
    return await run2(positionals, values, io);
  } catch (e) {
    if (e instanceof NexusError) {
      io.err(`nexus: ${e.message}`);
      return 1;
    }
    throw e;
  }
}
function need(value, what) {
  if (!value) throw new NexusError(`Missing ${what}`);
  return value;
}
var BUILD_COMMANDS = /* @__PURE__ */ new Set(["phase", "stage", "guardrail", "log", "gate", "check", "ledger", "plan"]);
var flagsOf = (usage) => [...usage.matchAll(/--([a-z][a-z-]*)/g)].map((m) => m[1] ?? "");
var inWords = (items) => items.length < 2 ? items[0] ?? "" : `${items.slice(0, -1).join(", ")} and ${items.at(-1) ?? ""}`;
function strayFlag(words, flags) {
  const spec = COMMANDS.find((c) => commandName(c) === words.slice(0, 2).join(" ")) ?? COMMANDS.find((c) => commandName(c) === (words[0] ?? ""));
  if (!spec) return null;
  for (const flag of flags) {
    if (flag === "help" || flagsOf(spec.usage).includes(flag)) continue;
    if (flag === "build") {
      if (BUILD_COMMANDS.has(words[0] ?? "")) continue;
      return `--build is only used by commands that act on the checkout's build, not \`nexus ${commandName(spec)}\``;
    }
    const users = COMMANDS.filter((c) => flagsOf(c.usage).includes(flag)).map((c) => `\`nexus ${commandName(c)}\``);
    return `--${flag} is only used by ${inWords(users)}`;
  }
  return null;
}
async function run2(p, o, io) {
  const [cmd, ...rest] = p;
  const stray = strayFlag(p, Object.keys(o).filter((k) => o[k] !== void 0));
  if (stray) throw new NexusError(stray);
  if (cmd === "hook") {
    try {
      const raw2 = await io.readStdin();
      let input = {};
      try {
        input = JSON.parse(raw2 || "{}");
      } catch {
        input = {};
      }
      const adapter = adapterFor(currentHarness());
      const hookInput = adapter.toHookInput(input);
      const out = adapter.toHookOutput(hookInput ? runHook(hookInput, { cli: cliPath(io), now: /* @__PURE__ */ new Date() }) : "");
      if (out) io.out(out);
    } catch {
    }
    return 0;
  }
  if (cmd === "guard") {
    const raw2 = await io.readStdin();
    let input = {};
    try {
      input = JSON.parse(raw2 || "{}");
    } catch {
      input = {};
    }
    const text = runGuard(input, { home: homedir2(), win: process.platform === "win32", now: /* @__PURE__ */ new Date() });
    if (text) io.out(text);
    return 0;
  }
  if (cmd === "builds") {
    const root2 = findBuildRoot(io.cwd);
    const names = root2 ? listBuilds(root2) : [];
    if (!root2 || !names.length) {
      io.out("No builds in this checkout.");
      return 0;
    }
    const active = new Set(activeBuilds(root2));
    const rows = names.map((name) => {
      const state = active.has(name) ? "active" : "finished";
      try {
        const b = readBuild(root2, name);
        return [name, `phase ${currentPhase(b)}`, `stage ${b.stage}`, state, b.branch];
      } catch (e) {
        const reason2 = e.message.replace(/\s+/g, " ").trim();
        return [name, `unreadable: ${reason2}`, state];
      }
    });
    const readable = rows.filter((r) => r.length === 5);
    const widths = [0, 1, 2, 3].map((i) => Math.max(...(i === 0 ? rows : readable).map((r) => (r[i] ?? "").length)));
    for (const r of rows) {
      const cells = r.length === 5 ? r.map((c, i) => c.padEnd(widths[i] ?? 0)) : [(r[0] ?? "").padEnd(widths[0] ?? 0), ...r.slice(1)];
      io.out(cells.join("  ").trimEnd());
    }
    return 0;
  }
  if (cmd === "new") {
    const name = need(rest[0], "a build name");
    const root2 = findRepoRoot(io.cwd);
    if (o.check) {
      const c = checkNewBuild(root2, { name, ...o.phase !== void 0 ? { phase: o.phase } : {} });
      io.out(`ok: would start build "${c.name}" with phase "${c.phase}"`);
      return 0;
    }
    const dir = createBuild(root2, { name, ...o.summary !== void 0 ? { summary: o.summary } : {}, branch: o.branch ?? branchLabel(root2), now: io.now(), ...o.phase !== void 0 ? { phase: o.phase } : {} });
    io.out(`Started build "${name}" in ${relative12(io.cwd, dir) || "."}`);
    return 0;
  }
  if (cmd === "serve") {
    const root2 = findRepoRoot(io.cwd);
    const cockpitDir = o.cockpit ? resolve18(io.cwd, o.cockpit) : io.env["NEXUS_COCKPIT_DIR"] ?? defaultCockpitDir();
    const port = o.port === void 0 ? 4410 : Number(o.port);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new NexusError("--port must be a whole number from 0 to 65535");
    const running = await startServer({ root: root2, cockpitDir, port });
    for (const line3 of serveLines(running)) io.out(line3);
    if (o.open) openBrowser(running.url);
    return 0;
  }
  if (cmd === "init") {
    const root2 = resolve18(io.cwd, rest[0] ?? ".");
    if (!existsSync41(root2)) throw new NexusError(`${rest[0] ?? root2} doesn't exist`);
    const answers = o.answers ? readAnswers2(resolve18(io.cwd, o.answers)) : EMPTY_ANSWERS;
    for (const line3 of overrideLines(io)) io.out(line3);
    const r = await runInit(root2, { standard: standardDir(io), answers, fetcher: o["no-plugins"] ? null : fetcherFor(io), check: Boolean(o.check) });
    if (r.plan.problems.length) {
      io.err("nexus init: stopped; nothing was written:");
      for (const p2 of r.plan.problems) io.err(`- ${p2}`);
      if (r.unreachable) io.err(OFFLINE_HINT);
      return 1;
    }
    io.out(`nexus init: ${o.check ? "would set up" : "set up"} ${root2}`);
    for (const line3 of describePlan(r.plan)) io.out(line3);
    if (r.downloads === null) io.out("  skip     plugins and theme (--no-plugins): run `nexus obsidian install` later");
    else if (o.check) io.out(`  download ${r.downloads} pinned plugin and theme files`);
    if (!r.written) return 0;
    const gen = planGenerate(root2);
    applyGenerate(root2, gen);
    io.out(`  generate ${gen.writes.length} written`);
    const report = checkVault(root2);
    io.out(formatReport(report).at(-1) ?? "");
    return exitCode(report);
  }
  if (cmd === "obsidian") {
    if (rest[0] !== "install") throw new NexusError("Use `obsidian install [root] [--check]`");
    const root2 = resolve18(io.cwd, rest[1] ?? ".");
    for (const line3 of overrideLines(io)) io.out(line3);
    const r = await runObsidianInstall(root2, { standard: standardDir(io), fetcher: fetcherFor(io), check: Boolean(o.check) });
    if (r.problems.length) {
      io.err("nexus obsidian install: stopped; nothing was written:");
      for (const p2 of r.problems) io.err(`- ${p2}`);
      if (r.unreachable) io.err("No network? Run it again once online.");
      return 1;
    }
    io.out(`${r.present.length} pinned files in place, ${r.missing.length} ${o.check ? "to download" : "downloaded"}`);
    return 0;
  }
  if (cmd === "governance") {
    if (rest[0] !== "list") {
      io.err("nexus: Use `governance list [root] [--json] [--outside]`");
      return 2;
    }
    const root2 = rest[1] ? resolve18(io.cwd, rest[1]) : findRepoRoot(io.cwd);
    for (const k of ["NEXUS_INVENTORY_CEILING", "NEXUS_INVENTORY_MANAGED"]) if (io.env[k]) io.err(`nexus: using ${k}=${io.env[k] ?? ""}`);
    const inv = fullInventory(root2, inventoryEnv(io.env));
    if (o.json) io.out(JSON.stringify(o.outside ? outsideOnly(inv) : inv, null, 2));
    else {
      for (const l of formatInventory(inv, { outside: Boolean(o.outside) })) io.out(l);
      if (inv.setting) io.out(formatSetting(inv.setting));
    }
    return 0;
  }
  if (cmd === "review") {
    const root2 = findRepoRoot(io.cwd);
    if (rest[0] === "open") {
      const file = resolve18(io.cwd, need(rest[1], "a request file"));
      let data;
      try {
        data = readJson(file);
      } catch (e) {
        throw new NexusError(`Could not read ${rest[1] ?? ""}: ${e.message}`);
      }
      const r = openReview(root2, data, io.now(), inventoryEnv(io.env));
      const n = r.items?.length ?? 0;
      io.out(`Opened review "${r.name}" (${n} row${n === 1 ? "" : "s"}). It is waiting in the cockpit's Repo view.`);
      return 0;
    }
    if (rest[0] === "apply") {
      const name = need(rest[1], "a review name");
      const a = applyReview(root2, name, io.now());
      const rows = Object.entries(a.marks);
      const count2 = (m) => rows.filter(([, v]) => v === m).length;
      io.out(`Applied review "${name}": ${count2("accepted")} kept, ${count2("research")} to adjust, ${count2("declined")} to remove. Its permits are closed.`);
      for (const [row, mark] of rows) {
        if (mark === "accepted") continue;
        const note = Object.hasOwn(a.notes, row) ? a.notes[row] : void 0;
        const target = Object.hasOwn(a.targets, row) ? a.targets[row] : void 0;
        io.out(`  ${mark === "declined" ? "remove" : "adjust"}  ${row} \xB7 ${target ?? "(no longer listed or reviewable)"}${note ? ` \xB7 note: ${note}` : ""}`);
      }
      return 0;
    }
    if (rest[0] === "list") {
      const problems = [];
      const states = listReviews(root2, problems);
      if (!states.length && !problems.length) io.out("No reviews in this repo.");
      for (const s of states) io.out(`${s.request.name}  ${s.answers === null ? "waiting" : s.read === null ? "answered" : "applied"}  ${s.request.title}`);
      for (const p2 of problems) io.err(`nexus: ${p2}`);
      return 0;
    }
    throw new NexusError("Use `review open <request.json>`, `review apply <name>` or `review list`");
  }
  if (cmd === "docs") {
    if (rest[0] === "upgrade") {
      const root2 = rest[1] ? resolve18(io.cwd, rest[1]) : findVaultRoot(io.cwd) ?? io.cwd;
      for (const line3 of overrideLines(io)) io.out(line3);
      const plan = planUpgrade(root2, standardDir(io));
      const blocked = upgradeRefusal(root2);
      const refusal = plan.problems[0] ?? (o.check ? null : blocked);
      if (refusal) {
        io.err(`nexus docs upgrade: ${refusal}`);
        return 1;
      }
      if (!plan.adds.length && !plan.contract) {
        io.out(`nexus docs upgrade: the vault already follows contract ${CONTRACT_VERSION}`);
        return 0;
      }
      const lines2 = plan.adds.map((a) => `  add      ${a.path}`);
      if (plan.contract) lines2.push(`  contract ${plan.contract.from === null ? "none" : String(plan.contract.from)} \u2192 ${plan.contract.to}`);
      if (o.check) {
        for (const line3 of lines2) io.out(line3);
        if (blocked) io.out(`  blocked  ${blocked}`);
        io.out(`nexus docs upgrade --check: ${plan.adds.length} to add; nothing written`);
        return 0;
      }
      applyUpgrade(root2, plan);
      for (const line3 of lines2) io.out(line3);
      io.out(`nexus docs upgrade: ${plan.adds.length} added; the vault follows contract ${CONTRACT_VERSION}`);
      return 0;
    }
    if (rest[0] === "generate") {
      const root2 = rest[1] ? resolve18(io.cwd, rest[1]) : findVaultRoot(io.cwd) ?? io.cwd;
      const plan = planGenerate(root2);
      if (o.check) {
        for (const i of plan.issues) io.out(`  ${i.kind.padEnd(8)} ${i.file}`);
        for (const w of plan.warnings) io.out(`  warning  ${w}`);
        io.out(`${plan.expected.size} generated files expected: ${plan.issues.length} to fix`);
        return plan.issues.length ? 1 : 0;
      }
      applyGenerate(root2, plan);
      io.out(`nexus docs generate: ${plan.writes.length} written, ${plan.removes.length} removed`);
      for (const f of plan.writes) io.out(`  write    ${f}`);
      for (const f of plan.removes) io.out(`  remove   ${f}`);
      for (const w of plan.warnings) io.out(`  warning  ${w}`);
      return 0;
    }
    if (rest[0] === "touched") {
      const root2 = rest[1] ? resolve18(io.cwd, rest[1]) : findVaultRoot(io.cwd) ?? findRepoRoot(io.cwd);
      const report = touchedNotes(root2, o.since !== void 0 ? { since: o.since } : {});
      if (o.json) io.out(JSON.stringify(report, null, 2));
      else for (const line3 of formatTouched(report)) io.out(line3);
      return 0;
    }
    if (rest[0] === "audit") {
      const root2 = rest[1] ? resolve18(io.cwd, rest[1]) : findVaultRoot(io.cwd) ?? findRepoRoot(io.cwd);
      const report = auditVault(root2);
      if (o.json) io.out(JSON.stringify(report, null, 2));
      else for (const line3 of formatAudit(report)) io.out(line3);
      return 0;
    }
    if (rest[0] !== "check") throw new NexusError("Use `docs check [root] [--file <path>] [--stale] [--json]`, `docs touched [root] [--since <ref>] [--json]`, `docs audit [root] [--json]`, `docs generate [root] [--check]` or `docs upgrade [root] [--check]`");
    const args = [...rest[1] ? [rest[1]] : [], ...o.file ? ["--file", o.file] : [], ...o.stale ? ["--stale"] : [], ...o.json ? ["--json"] : []];
    return runDocsCheck(args, { cwd: io.cwd, out: io.out, err: io.err, readStdin: io.readStdin });
  }
  if (cmd === "doctor") {
    if (rest[0] === "docs") {
      const root2 = findVaultRoot(io.cwd) ?? findRepoRoot(io.cwd);
      const results2 = doctorDocs(root2, {
        bundle: fileURLToPath(new URL("./docs-check.mjs", import.meta.url)),
        // Antigravity's PostToolUse can't hand a docs check back to the agent, so its package has no docs hook.
        hooks: currentHarness() === "antigravity" ? null : fileURLToPath(new URL("../hooks/hooks.json", import.meta.url))
      });
      for (const r of results2) {
        if (r.ok) io.out(`ok    ${r.text}`);
        else io.err(`FAIL  ${r.text}`);
      }
      return results2.every((r) => r.ok) ? 0 : 1;
    }
    if (rest[0] === "guard") {
      io.out(wallStrength(currentHarness()));
      try {
        const mod = await import(new URL("./guard-core.mjs", import.meta.url).href);
        if (typeof mod.runGuard !== "function") throw new Error("guard-core.mjs has no runGuard export");
        io.out("ok    the guard bundle loads");
      } catch (e) {
        const first = (e instanceof Error ? e.message : String(e)).split(/\r?\n/)[0] ?? "";
        io.err(`FAIL  The guard bundle didn't load: ${first}. Rebuild the plugin (pnpm build) or reinstall it.`);
        return 1;
      }
      const entry = spawnSync2(process.execPath, [fileURLToPath(new URL("./guard.mjs", import.meta.url))], { input: "{}", encoding: "utf8" });
      if (entry.status === 0) {
        io.out("ok    the hook entry runs");
        return 0;
      }
      io.err(`FAIL  The hook entry didn't run (exit ${String(entry.status)}): ${(entry.stderr || "").split(/\r?\n/)[0] ?? ""}. Rebuild the plugin (pnpm build) or reinstall it.`);
      return 1;
    }
    if (rest[0] !== "superpowers") throw new NexusError("Use `doctor guard`, `doctor docs` or `doctor superpowers [--path <version folder>]`");
    const harness = currentHarness();
    const codexHome = io.env["CODEX_HOME"];
    const dir = o.path ? resolve18(io.cwd, o.path) : findSuperpowers(homedir2(), harness, { root: findRepoRoot(io.cwd), ...codexHome ? { codexHome: resolve18(codexHome) } : {} });
    if (!dir) throw new NexusError(`Could not find Superpowers under ${superpowersWhere(harness)}. Pass --path <version folder>.`, 404);
    const anchors = readAnchors(fileURLToPath(new URL("../reference/superpowers.md", import.meta.url)));
    const results = checkAnchors(dir, anchors);
    io.out(`Superpowers at ${dir}`);
    const wording = (t) => `"${t.text}"${t.version ? ` (${t.version}${t.file ? `, in ${t.file}` : ""})` : ""}`;
    for (const r of results) {
      if (r.matched) io.out(`ok    ${r.anchor.file}: ${wording(r.matched)}`);
      else io.err(`FAIL  ${r.anchor.file}: ${anchorTexts(r.anchor).map(wording).join(" or ")}. ${r.anchor.breaks}`);
    }
    const failed = results.filter((r) => !r.ok).length;
    io.out(failed ? `${failed} of ${results.length} anchors are missing. Read reference/superpowers.md before relying on ${skillCommand("plan")}.` : `All ${results.length} anchors found.`);
    return failed ? 1 : 0;
  }
  if (cmd === "decommission") {
    if (rest[0] !== "check" && rest[0] !== "apply") throw new NexusError("Use `decommission check <build>` or `decommission apply <build>`");
    const root2 = findBuildRoot(io.cwd);
    if (!root2) throw new NexusError("No .build/ folder here or above, so there is no build to decommission.", 404);
    const build2 = resolveBuild(root2, need(rest[1], "a build name"));
    if (rest[0] === "apply") {
      const a = applyDecommission(root2, build2, { standard: standardDir(io), env: io.env });
      const folder = a.left ? `${a.left}/ is still held open: remove it once nothing uses it (\`git clean -fd ${a.left}/\`).` : `.build/${build2}/ removed.`;
      const carried = a.carried.length ? `${a.carried.length} carried from the scratch folders, ` : "";
      io.out(`Decommissioned "${build2}" in one commit (${a.commit.slice(0, 7)}): ${a.archived.length} archived, ${carried}${a.decisions} decisions and ${a.issues} issues logged, ${a.generated.length} generated; the record is ${a.buildRecord}; ${folder}`);
      if (a.upgraded.length) io.out(`  the vault was upgraded: ${a.upgraded.join(", ")}`);
      for (const s of a.skipped) io.out(`  left in place, not carried (${s.why}): ${s.path}`);
      for (const h of a.held ?? []) io.out(`  carried, but still held open: remove it once nothing uses it: ${h}`);
      return 0;
    }
    const problems = decommissionProblems(root2, build2, "check");
    if (problems.length) {
      io.err(`nexus decommission check: "${build2}" isn't ready; nothing was changed:`);
      for (const pr of problems) io.err(`- ${pr}`);
      return 1;
    }
    for (const l of commitLines(buildCommits(root2, build2))) io.out(l);
    io.out(`nexus decommission check: "${build2}" can be decommissioned`);
    return 0;
  }
  const root = findBuildRoot(io.cwd);
  if (!root) throw new NexusError("No .build/ folder here or above. Start a build with `nexus new <name>`.", 404);
  const build = resolveBuild(root, o.build);
  switch (cmd) {
    case "stage": {
      const stage = need(rest[0], "a stage");
      changeStage(root, build, stage, io.now());
      io.out(`Stage set to ${stage}`);
      return 0;
    }
    case "guardrail":
      return guardrailCommand(root, build, rest, o, io);
    case "log":
      return logCommand(root, build, rest, o, io);
    case "gate":
      return gateCommand(root, build, rest, io);
    case "phase": {
      if (rest[0] === "status") {
        io.out(describeStatus(phaseStatus(root, build, new Date(io.now()))));
        return 0;
      }
      if (rest[0] !== "start") throw new NexusError("Use `phase start <name> [--branch <b>]` or `phase status`");
      const phaseName = need(rest[1], "a phase name");
      if (o.check) {
        checkPhaseStart(root, build, phaseName);
        io.out(`ok: would start phase "${phaseName}" of build "${build}"`);
        return 0;
      }
      const next = startPhase(root, build, phaseName, { branch: o.branch ?? branchLabel(root), now: io.now() });
      const count2 = next.phases?.length ?? 1;
      io.out(`Started phase "${next.phase}" (${count2} of ${count2}) at stage planning.`);
      return 0;
    }
    case "check": {
      const snapshot = readSnapshot(root, build);
      if (!snapshot.problems.length) {
        io.out(`${build}: every file is valid`);
        return 0;
      }
      for (const pr of snapshot.problems) io.err(`${pr.file}: ${pr.message}`);
      return 1;
    }
    case "ledger": {
      if (rest[0] !== "import") throw new NexusError("Use `ledger import <progress.md>`");
      const file = resolve18(io.cwd, need(rest[1], "a ledger file"));
      let text;
      try {
        text = readFileSync26(file, "utf8");
      } catch (e) {
        throw new NexusError(`Could not read ${rest[1]}: ${e.message}`);
      }
      const r = importRun(root, build, text, file, io.now());
      io.out(`Imported ${r.rulings} rulings and ${r.minors} deferred minors (${r.skipped} already there).`);
      if (r.noRecord) io.out(`plan.json can't be read (${unnamed(r.noRecord)}), so no task record was kept.`);
      else io.out(r.plan ? `Kept the task record for "${r.plan}": ${r.done} of ${r.total} tasks done.` : "This ledger names no indexed plan, so no task record was kept.");
      if (r.asBuilt) io.out(`Kept the run's as-built notes at ${r.asBuilt}.`);
      if (r.noNotes) io.out(`The run's as-built notes can't be read (${unnamed(r.noNotes)}), so none were kept.`);
      return 0;
    }
    case "plan": {
      if (rest[0] === "index") {
        const gate = need(rest[1], "a plan gate name");
        io.out(indexLine(indexPlanGate(root, build, gate, io.now()), gate));
        return 0;
      }
      if (rest.length) throw new NexusError("Use `plan [--phase <name>]` or `plan index <gate>`");
      const snapshot = readSnapshot(root, build);
      const unreadable = snapshot.problems.find((pr) => pr.file === "plan.json");
      if (unreadable) {
        io.err(`plan.json can't be read: ${unnamed(unreadable.message)}`);
        return 1;
      }
      const phase = o.phase ?? currentPhase(readBuild(root, build));
      const plan = currentPlanFor(snapshot.plan, phase);
      if (!plan) {
        io.out(`No approved plan for ${phase} yet. It appears once its plan gate is approved.`);
        return 0;
      }
      const progress = snapshot.planProgress[plan.id];
      const s = summarize(plan, progress);
      io.out(`${plan.title} (${plan.phase}, approved at ${plan.gate})`);
      io.out(s.when ? `${s.text} \xB7 ${s.when.label} ${utcMinute(s.when.time)}` : s.text);
      if (s.notice) io.out(s.notice);
      const rows = plan.tasks.map((t) => {
        const p2 = progress?.tasks[t.id];
        return [p2 ? stateText(p2) : "pending", t.title, p2?.commits ?? ""];
      });
      const stateWidth = Math.max(0, ...rows.map((r) => r[0].length));
      const titleWidth = Math.max(0, ...rows.map((r) => r[1].length));
      for (const [state, title, commits] of rows) io.out(`${state.padEnd(stateWidth)}  ${title.padEnd(titleWidth)}  ${commits}`.trimEnd());
      if (!rows.length) io.out(`${plan.document.split("/").at(-1) ?? plan.document} has no tasks nexus can read.`);
      return 0;
    }
    default:
      throw new NexusError(`Unknown command "${cmd}"

${USAGE}`);
  }
}
function unnamed(message2) {
  return message2.replace(/^plan\.json (?:is |cannot be read: )?/, "");
}
function utcMinute(time2) {
  const at = new Date(time2);
  return Number.isNaN(at.getTime()) ? time2 : `${at.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
function knownTopic(root, build, topic) {
  const topics = buildTopics(root, build);
  if (topics.includes(topic)) return topic;
  throw new NexusError(topics.length ? `No concept topic "${topic}" in this build. Topics: ${topics.join(", ")}.` : "This build has no concept topics yet.");
}
function logCommand(root, build, rest, o, io) {
  const [action, logArg, name, status] = rest;
  const log = need(logArg, "a log name (decisions, issues, changes, questions)");
  assertLogName(log);
  if (log === "guardrails") throw new NexusError("Guardrails have their own command: `nexus guardrail propose|withdraw|list`.");
  if (action === "add") {
    const entry = {
      name: need(name, "an entry name"),
      text: need(o.text, "--text"),
      status: need(o.status, "--status"),
      source: need(o.source, "--source"),
      time: io.now(),
      phase: currentPhase(readBuild(root, build)),
      ...o.note ? { note: o.note } : {},
      ...o.quote ? { quote: o.quote } : {},
      ...o.commit ? { commit: o.commit } : {},
      ...o.topic ? { topic: knownTopic(root, build, o.topic) } : {}
    };
    addEntry(root, build, log, entry);
    io.out(`Added "${entry.name}" to the ${log} log`);
    return 0;
  }
  if (action === "status") {
    const entry = setStatus(root, build, log, need(name, "an entry name"), need(status, "a status"));
    io.out(`"${entry.name}" is now ${entry.status}`);
    return 0;
  }
  throw new NexusError("Use `log add` or `log status`");
}
function gateCommand(root, build, rest, io) {
  const [action, arg] = rest;
  if (action === "open") {
    const file = resolve18(io.cwd, need(arg, "a request file"));
    let data;
    try {
      data = readJson(file);
    } catch (e) {
      throw new NexusError(`Could not read ${arg}: ${e.message}`);
    }
    const input = data;
    const request = openGate(root, build, { ...input, phase: input.phase ?? currentPhase(readBuild(root, build)) }, io.now());
    io.out(`Opened gate "${request.name}" (${request.type}). It is waiting in the cockpit.`);
    return 0;
  }
  if (action === "apply") {
    io.out(describeApply(applyAnswers(root, build, need(arg, "a gate name"), io.now())));
    return 0;
  }
  throw new NexusError("Use `gate open` or `gate apply`");
}
function guardrailCommand(root, build, rest, o, io) {
  const [action, name] = rest;
  if (action === "propose") {
    const entry = proposeGuardrail(
      root,
      build,
      {
        name: need(name, "a guardrail name"),
        text: need(o.text, "--text"),
        source: need(o.source, "--source"),
        raisedBy: need(o["raised-by"], "--raised-by (user, claude or agent)"),
        phase: currentPhase(readBuild(root, build)),
        ...o.quote ? { quote: o.quote } : {},
        ...o.note ? { note: o.note } : {}
      },
      io.now()
    );
    io.out(`Proposed guardrail "${entry.name}". It applies only once the user accepts it at a gate.`);
    return 0;
  }
  if (action === "withdraw") {
    io.out(`Withdrew guardrail "${withdrawGuardrail(root, build, need(name, "a guardrail name"), readSnapshot(root, build).gates).name}"`);
    return 0;
  }
  if (action === "list") {
    const views = readSnapshot(root, build, { progress: false }).guardrails;
    if (o.accepted) {
      const accepted = views.filter((v) => v.state === "accepted");
      io.out(accepted.length ? accepted.map((v) => `- ${v.entry.text} (${v.entry.name})`).join("\n") : "No accepted guardrails yet.");
      return 0;
    }
    if (!views.length) io.out("No guardrails in this build yet.");
    for (const v of views) io.out(`${v.state.padEnd(9)} ${v.entry.name}: ${v.entry.text}`);
    return 0;
  }
  throw new NexusError("Use `guardrail propose`, `guardrail withdraw` or `guardrail list`");
}
function serveLines(running) {
  return [`nexus cockpit: ${running.url}`, `nexus concept pages: ${running.assets}`];
}
function describeApply(s) {
  const lines2 = [`Applied gate "${s.gate}".`];
  if (s.type === "mark-list") {
    lines2.push(`Accepted: ${s.accepted.join(", ") || "none"}`, `Research: ${s.research.join(", ") || "none"}`, `Declined: ${s.declined.join(", ") || "none"}`);
    if (s.retired?.length) lines2.push(`Retired: ${s.retired.join(", ")}`);
    if (s.kept?.length) lines2.push(`Kept, not retired: ${s.kept.join(", ")}`);
    if (s.closed.length) lines2.push(`Closed questions: ${s.closed.join(", ")}`);
    if (s.reopened.length) lines2.push(`Reopened as questions: ${s.reopened.join(", ")}`);
  }
  if (s.choice) lines2.push(`Picked: ${s.choice}`);
  if (s.choices) lines2.push(`Combine: ${s.choices.join(", ")}`);
  if (s.none) lines2.push("None of these.");
  if (s.decision) lines2.push(s.decision === "approve" ? "Approved." : "Sent back.");
  if (s.log === "guardrails") lines2.push("Guardrail marks stay in the answers file; `nexus guardrail list` shows each guardrail's state.");
  if (s.rowNotes) lines2.push("Row notes:", ...Object.entries(s.rowNotes).map(([row, note]) => `- ${row}: ${note}`));
  if (s.note) lines2.push(`Note from the user: ${s.note}`);
  if (s.next) lines2.push(`Next: ${s.next}`);
  if (s.indexed) lines2.push(indexLine(s.indexed, s.gate));
  lines2.push("Commit the build folder to record this review.");
  return lines2.join("\n");
}
function branchLabel(root) {
  if (!insideGit(root)) return "none";
  return currentBranch(root) ?? "detached";
}
function cliPath(io) {
  const pluginRoot = io.env["CLAUDE_PLUGIN_ROOT"];
  const path = pluginRoot ? `${pluginRoot.replace(/[\\/]+$/, "")}/bin/nexus.mjs` : process.argv[1] ?? "nexus.mjs";
  return path.replace(/\\/g, "/");
}
function standardDir(io) {
  return io.env["NEXUS_STANDARD_DIR"] ?? fileURLToPath(new URL("../standard/", import.meta.url));
}
function fetcherFor(io) {
  const mirror = io.env["NEXUS_OBSIDIAN_MIRROR"];
  return mirror ? mirrorFetcher(mirror) : fetchBytes;
}
var OFFLINE_HINT = "No network? Run `nexus init --no-plugins` now and `nexus obsidian install` once online.";
function overrideLines(io) {
  return ["NEXUS_STANDARD_DIR", "NEXUS_OBSIDIAN_MIRROR"].flatMap((k) => io.env[k] ? [`nexus: using ${k}=${io.env[k]}`] : []);
}
function defaultCockpitDir() {
  return fileURLToPath(new URL("../cockpit/", import.meta.url));
}
function openBrowser(url) {
  const [command, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  execFile(command, args, () => {
  });
}
function readStream(stream) {
  return new Promise((done, fail) => {
    let data = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => data += chunk);
    stream.on("end", () => done(data));
    stream.on("error", fail);
  });
}
function defaultIO() {
  return {
    cwd: process.cwd(),
    out: (line3) => process.stdout.write(`${line3}
`),
    err: (line3) => process.stderr.write(`${line3}
`),
    now: () => isoNow(),
    readStdin: () => process.stdin.isTTY ? Promise.resolve("") : readStream(process.stdin),
    env: process.env
  };
}

// scripts/bin.ts
main(process.argv.slice(2), defaultIO()).then(
  (code) => {
    process.exitCode = code;
  },
  (e) => {
    process.stderr.write(`nexus: unexpected error: ${e.stack ?? String(e)}
`);
    process.exitCode = ["hook", "guard"].includes(process.argv[2] ?? "") ? 0 : 1;
  }
);
