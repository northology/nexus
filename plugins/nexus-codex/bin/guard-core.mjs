import { createRequire as __nexusRequire } from 'node:module'; const require = __nexusRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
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
    function str(strs, ...args) {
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
    exports.str = str;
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
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify;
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
    var line = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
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
    function unescapeFragment(str) {
      return unescapeJsonPointer(decodeURIComponent(str));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str) {
      return encodeURIComponent(escapeJsonPointer(str));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str) {
      if (typeof str == "number")
        return `${str}`;
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str) {
      return str.replace(/~1/g, "/").replace(/~0/g, "~");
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
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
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
    function extraErrorProps(cxt, { params, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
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
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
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
      return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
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
    function escapeJsonPtr(str) {
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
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
      let count = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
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
      const { es5, lines } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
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
      let _sch = resolve2.call(this, root, ref);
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
    function resolve2(root, ref) {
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
    function findToken(str, token) {
      let ind = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === token) ind++;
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
        parse2(serialize(uri, options), options);
      }
      return uri;
    }
    function resolve2(baseURI, relativeURI, options) {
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
    function resolveComponent(base, relative3, options, skipNormalization) {
      const target = {};
      if (!skipNormalization) {
        base = parse2(serialize(base, options), options);
        relative3 = parse2(serialize(relative3, options), options);
      }
      options = options || {};
      if (!options.tolerant && relative3.scheme) {
        target.scheme = relative3.scheme;
        target.userinfo = relative3.userinfo;
        target.host = relative3.host;
        target.port = relative3.port;
        target.path = removeDotSegments(relative3.path || "");
        target.query = relative3.query;
      } else {
        if (relative3.userinfo !== void 0 || relative3.host !== void 0 || relative3.port !== void 0) {
          target.userinfo = relative3.userinfo;
          target.host = relative3.host;
          target.port = relative3.port;
          target.path = removeDotSegments(relative3.path || "");
          target.query = relative3.query;
        } else {
          if (!relative3.path) {
            target.path = base.path;
            if (relative3.query !== void 0) {
              target.query = relative3.query;
            } else {
              target.query = base.query;
            }
          } else {
            if (relative3.path[0] === "/") {
              target.path = removeDotSegments(relative3.path);
            } else {
              if ((base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0) && !base.path) {
                target.path = "/" + relative3.path;
              } else if (!base.path) {
                target.path = relative3.path;
              } else {
                target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative3.path;
              }
              target.path = removeDotSegments(target.path);
            }
            target.query = relative3.query;
          }
          target.userinfo = base.userinfo;
          target.host = base.host;
          target.port = base.port;
        }
        target.scheme = base.scheme;
      }
      target.fragment = relative3.fragment;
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
    function parse2(uri, opts) {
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
      resolve: resolve2,
      resolveComponent,
      equal,
      serialize,
      parse: parse2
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
    var defaultRegExp = (str, flags) => new RegExp(str, flags);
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
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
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
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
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
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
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
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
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
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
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

// hooks/guard.ts
import { existsSync as existsSync9, readdirSync as readdirSync7, readFileSync as readFileSync5, statSync as statSync4 } from "node:fs";
import { hostname } from "node:os";
import { dirname as dirname5, join as join8, posix as posix2 } from "node:path";

// core/config.ts
import { existsSync as existsSync2 } from "node:fs";
import { isAbsolute, join as join2 } from "node:path";

// core/schemas.ts
var import_ajv = __toESM(require_ajv(), 1);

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
    },
    paused: {
      type: "object",
      required: ["gate", "at"],
      additionalProperties: false,
      description: "Present only while the build is paused via an approved pause-<phase>-<n> gate with no resumed marker.",
      properties: {
        gate: { $ref: "urn:nexus:schema:defs#/definitions/name" },
        at: { $ref: "urn:nexus:schema:defs#/definitions/time" }
      }
    },
    pauses: {
      type: "array",
      description: "Completed pause/resume history, in order.",
      items: {
        type: "object",
        required: ["gate", "pausedAt", "resumedAt"],
        additionalProperties: false,
        properties: {
          gate: { $ref: "urn:nexus:schema:defs#/definitions/name" },
          pausedAt: { $ref: "urn:nexus:schema:defs#/definitions/time" },
          resumedAt: { $ref: "urn:nexus:schema:defs#/definitions/time" }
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
  description: "logs/questions.json: items still exploring or marked for revision. Planning items start here.",
  type: "object",
  required: ["entries"],
  additionalProperties: false,
  properties: {
    entries: {
      type: "array",
      items: {
        allOf: [
          { $ref: "urn:nexus:schema:log-entry" },
          { properties: { status: { enum: ["exploring", "revise", "answered"] } } }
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
  description: "Written by the agent. mark-list, review and maintain need items, concept-pick needs options (2+), approve has neither.",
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
    type: { enum: ["mark-list", "concept-pick", "approve", "review", "maintain"], description: "What the user does. review and maintain live in .nexus/reviews/ and open with nexus review open." },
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
          target: { type: "string", minLength: 1, description: "review (required, exact inventory location) or maintain (optional repo path or anchored log id)." },
          lens: { enum: ["issues", "decisions", "rules", "graph", "alignment", "queue"], description: "maintain only: which gardening lens produced this finding." },
          action: {
            enum: ["close-issue", "dedupe-issue", "retarget-issue", "supersede-decision", "dedupe-decision", "flag-conflict", "merge-rules", "retire-rule", "scope-rule", "resolve-conflict", "update-note", "retire-note", "add-note", "fix-links", "regenerate", "calibrate-doc", "apply-queue"],
            description: "maintain only: the proposed maintenance action."
          },
          evidence: { type: "string", minLength: 1, description: "maintain only: concise file:line, commit hash, or quote backing the finding." },
          group: {
            enum: ["guardrail", "retire-guardrail", "close-issue", "supersede-decision", "repo-change", "canon-update"],
            description: "decommission mark-list only: partitions rows into typed approval groups with worded buttons and closure safety."
          },
          bucket: {
            enum: ["retain", "point-in-time"],
            description: "decommission guardrail rows only: pre-groups accepted guardrails into lasting operational/architectural rules (retain) versus build-scoped or sprint blast-radius guards (point-in-time)."
          },
          refBuild: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "decommission retire-guardrail, close-issue or supersede-decision rows: the earlier build that owns the referenced entry." },
          refName: { $ref: "urn:nexus:schema:defs#/definitions/name", description: "decommission retire-guardrail, close-issue or supersede-decision rows: the original entry slug when the row name is disambiguated across builds." },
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
          source: { enum: ["self", "design", "superpowers", "impeccable"], description: "What produced the option (design, superpowers, or self; impeccable kept for legacy gates)." },
          page: {
            type: "string",
            pattern: "^(?!.*\\.\\.)concepts/[^\\\\]+\\.(?:html|png|jpe?g|webp)$",
            description: "The concept page (HTML or raster image: .html, .png, .jpg, .jpeg, .webp), a path inside the build such as concepts/quiet-board.html or concepts/worlds/w1.png."
          },
          meta: {
            type: "object",
            additionalProperties: false,
            description: "Optional design or data-visualization study metadata (Track B idiom, task, sample size, data source).",
            properties: {
              track: { enum: ["ui", "viz"], description: "Which design studio track produced the option." },
              idiom: { type: "string", minLength: 1, description: "Chart or layout idiom name (e.g. slope-chart, dot-plot)." },
              task: { type: "string", minLength: 1, description: "Primary analytical or user task." },
              n: { anyOf: [{ type: "string", minLength: 1 }, { type: "number" }], description: "Sample size or row count shown in the study." },
              source: { type: "string", minLength: 1, description: "Dataset or sample source label." }
            }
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
      else: { properties: { items: { items: { not: { required: ["item"] } } } } }
    },
    {
      if: { required: ["type"], properties: { type: { const: "maintain" } } },
      then: {
        required: ["items"],
        properties: { items: { items: { required: ["lens", "action"], not: { required: ["retire"] } } } },
        not: { anyOf: [{ required: ["options"] }, { required: ["step"] }, { required: ["log"] }, { required: ["permit"] }, { required: ["topic"] }, { required: ["document"] }] }
      },
      else: { properties: { items: { items: { not: { anyOf: [{ required: ["lens"] }, { required: ["action"] }, { required: ["evidence"] }] } } } } }
    },
    {
      if: { not: { properties: { type: { enum: ["review", "maintain"] } } } },
      then: { properties: { items: { items: { not: { required: ["target"] } } } } }
    },
    {
      if: { not: { allOf: [{ required: ["step", "type"] }, { properties: { step: { const: "decommission" }, type: { const: "mark-list" } } }] } },
      then: { properties: { items: { items: { not: { anyOf: [{ required: ["group"] }, { required: ["bucket"] }, { required: ["refBuild"] }, { required: ["refName"] }] } } } } }
    },
    {
      if: { required: ["items"] },
      then: {
        properties: {
          items: {
            items: {
              allOf: [
                {
                  if: { not: { required: ["group"], properties: { group: { enum: ["retire-guardrail", "close-issue", "supersede-decision"] } } } },
                  then: { not: { anyOf: [{ required: ["refBuild"] }, { required: ["refName"] }] } }
                },
                {
                  if: { required: ["group"], properties: { group: { not: { const: "guardrail" } } } },
                  then: { not: { required: ["bucket"] } }
                }
              ]
            }
          }
        }
      }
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
      additionalProperties: { enum: ["accepted", "revise", "declined"] }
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
    },
    pins: {
      type: "array",
      maxItems: 50,
      description: "concept-pick only: optional visual review pins attached to the vote.",
      items: { $ref: "#/definitions/pin" }
    }
  },
  definitions: {
    pin: {
      type: "object",
      required: ["id", "page", "viewport", "theme", "xPct", "yPct", "kind", "note", "created"],
      additionalProperties: false,
      properties: {
        id: { type: "string", minLength: 1, maxLength: 64, description: "Stable pin identifier inside the feedback list." },
        page: { type: "string", minLength: 1, maxLength: 300, pattern: "\\S", description: "Relative HTML page path inside the build." },
        viewport: { type: "string", minLength: 1, maxLength: 64, pattern: "\\S", description: "Viewport preset key when the pin was dropped (e.g. fit, 1440, 375)." },
        theme: { enum: ["light", "dark"], description: "Active preview theme when the pin was dropped." },
        xPct: { type: "number", minimum: 0, maximum: 100, description: "Horizontal coordinate as a percentage of the frame width." },
        yPct: { type: "number", minimum: 0, maximum: 100, description: "Vertical coordinate as a percentage of the frame height." },
        scrollY: { type: "number", minimum: 0, description: "Optional iframe scroll offset in pixels when captured via the opt-in bridge." },
        docH: { type: "number", minimum: 0, description: "Optional iframe document height in pixels when captured via the opt-in bridge." },
        kind: { enum: ["keep", "tweak", "fix", "question"], description: "Pin review intent." },
        note: { type: "string", minLength: 1, maxLength: 2e3, pattern: "\\S", description: "Reviewer note for the agent." },
        created: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the pin was created." },
        resolved: { type: "boolean", description: "Whether the pin has been marked resolved (omitted when false)." }
      }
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
      description: "Markdown files holding the repo's and workspace's standing rules, relative to the repo root or absolute, no globs. The cockpit shows them read-only, and repo-local entries are protected by the wall during active builds."
    },
    protect: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Extra files to protect during a build: globs relative to the repo root, starting with ~/, or absolute. Added to the defaults; a repo can't remove a default."
    },
    harnesses: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", enum: ["claude-code", "codex", "antigravity"] },
      description: "Agent harnesses configured in this repository. Used by docs generate and decommission to update every harness's generated rules."
    },
    auditIgnore: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Extra path globs ignored from uncovered-file coverage in nexus docs maintain (added to built-in lockfile and minified bundle ignores)."
    },
    designReferences: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Optional repo-relative folders or files holding local visual or chart reference specimens for /nexus:design and craft lenses. Checked with linkRefusal and inside-repo containment."
    },
    designCanon: {
      type: "object",
      additionalProperties: false,
      description: "Optional repo-relative overrides for permanent Living Canon paths (defaults to docs/design/ when omitted).",
      properties: {
        kit: {
          type: "string",
          minLength: 1,
          description: "Repo-relative path to the Living Primitive Kit HTML file (e.g. docs/design/kit/kit.html)."
        },
        tokens: {
          type: "string",
          minLength: 1,
          description: "Repo-relative path to the W3C DTCG tokens JSON file (e.g. docs/design/tokens.json)."
        },
        plates: {
          type: "string",
          minLength: 1,
          description: "Repo-relative folder holding permanent master Plates & Textures (e.g. docs/design/plates)."
        }
      }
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
  required: ["answers", "components", "tags"],
  properties: {
    answers: { const: 1, description: "The answers file's format version." },
    components: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", not: { const: "shared" } }, description: "The repo's components, written to docs/_meta/components.md." },
    tags: { type: "array", uniqueItems: true, items: { type: "string", pattern: "^[a-z0-9]+([-_/][a-z0-9]+)*$" }, description: "Starter tags, written to docs/_meta/tags.md." },
    seeding: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["what", "where"], properties: { what: { type: "string", minLength: 1 }, where: { type: "string", minLength: 1 } } },
      description: "What already exists that the vault should describe: each a what and a where. Optional; defaults to empty."
    },
    harnesses: {
      type: "array",
      minItems: 1,
      uniqueItems: true,
      items: { type: "string", enum: ["claude-code", "codex", "antigravity"] },
      description: "Agent harnesses configured for this repository."
    },
    modules: {
      type: "object",
      additionalProperties: false,
      description: "Optional repository foundation modules scaffolded during init.",
      properties: {
        obsidianPack: { type: "boolean" },
        pythonUv: { type: "boolean" },
        nodePnpm: { type: "boolean" },
        githubCi: { type: "boolean" },
        license: { type: "string", enum: ["FSL-1.1-ALv2", "MIT", "Apache-2.0", "proprietary"] },
        hygiene: {
          oneOf: [
            { type: "boolean" },
            {
              type: "object",
              additionalProperties: false,
              properties: {
                editorconfig: { type: "boolean" },
                preCommit: { type: "boolean" }
              }
            }
          ]
        }
      }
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

// schemas/change-queue.schema.json
var change_queue_schema_default = {
  $id: "urn:nexus:schema:change-queue",
  title: "Repo change queue",
  description: "User-staged directions on Repo view items: stored in .build/<build>/change-queue.json during a build (walled) or gitignored .nexus/change-queue.json when idle. Never grants wall permits.",
  type: "object",
  required: ["version", "updated", "items"],
  additionalProperties: false,
  properties: {
    version: { const: 1, description: "Queue schema version." },
    updated: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the queue was last saved." },
    items: {
      type: "array",
      description: "Queued user directions for the agent.",
      items: { $ref: "#/definitions/queueItem" }
    }
  },
  definitions: {
    queueItem: {
      type: "object",
      required: ["id", "action", "section", "title", "note", "created"],
      additionalProperties: false,
      properties: {
        id: { type: "string", minLength: 1, maxLength: 64, description: "Stable item identifier inside the queue." },
        action: { enum: ["revise", "remove", "suggest"], description: "User direction on the item." },
        section: { enum: ["decisions", "issues", "rules", "memory"], description: "Repo section this direction belongs to." },
        targetId: { type: "string", pattern: "^[0-9a-f]{12}$", description: "Inventory id of an existing item (revise or remove)." },
        location: { type: "string", minLength: 1, description: "Display location of an existing item (revise or remove)." },
        title: { type: "string", minLength: 1, maxLength: 300, description: "Item title or suggested heading." },
        note: { type: "string", maxLength: 2e3, description: "User direction (required for revise and suggest; optional for remove)." },
        created: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the item was staged." }
      },
      allOf: [
        {
          if: { properties: { action: { enum: ["revise", "suggest"] } }, required: ["action"] },
          then: { properties: { note: { type: "string", minLength: 1, maxLength: 2e3, pattern: "\\S" } } }
        }
      ]
    }
  }
};

// schemas/design-feedback.schema.json
var design_feedback_schema_default = {
  $id: "urn:nexus:schema:design-feedback",
  title: "Design feedback",
  description: "User-placed visual review pins for a standalone design study. Written only via CSRF-checked cockpit endpoints into gitignored .scratch/design/<slug>/feedback.json; never mutates study HTML or vault files, and never grants wall permits.",
  type: "object",
  required: ["version", "updated", "pins"],
  additionalProperties: false,
  properties: {
    version: { const: 1, description: "Design feedback schema version." },
    updated: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the feedback file was last saved." },
    pins: {
      type: "array",
      maxItems: 100,
      description: "Visual review pins placed on study pages.",
      items: { $ref: "#/definitions/pin" }
    }
  },
  definitions: {
    pin: {
      type: "object",
      required: ["id", "page", "viewport", "theme", "xPct", "yPct", "kind", "note", "created"],
      additionalProperties: false,
      properties: {
        id: { type: "string", minLength: 1, maxLength: 64, description: "Stable pin identifier inside the feedback list." },
        page: { type: "string", minLength: 1, maxLength: 300, pattern: "\\S", description: "Relative HTML page path inside the study or build." },
        viewport: { type: "string", minLength: 1, maxLength: 64, pattern: "\\S", description: "Viewport preset key when the pin was dropped (e.g. fit, 1440, 375)." },
        theme: { enum: ["light", "dark"], description: "Active preview theme when the pin was dropped." },
        xPct: { type: "number", minimum: 0, maximum: 100, description: "Horizontal coordinate as a percentage of the frame width." },
        yPct: { type: "number", minimum: 0, maximum: 100, description: "Vertical coordinate as a percentage of the frame height." },
        scrollY: { type: "number", minimum: 0, description: "Optional iframe scroll offset in pixels when captured via the opt-in bridge." },
        docH: { type: "number", minimum: 0, description: "Optional iframe document height in pixels when captured via the opt-in bridge." },
        kind: { enum: ["keep", "tweak", "fix", "question"], description: "Pin review intent." },
        note: { type: "string", minLength: 1, maxLength: 2e3, pattern: "\\S", description: "Reviewer note for the agent." },
        created: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the pin was created." },
        resolved: { type: "boolean", description: "Whether the pin has been marked resolved (omitted when false)." }
      }
    }
  }
};

// schemas/visual-evidence.schema.json
var visual_evidence_schema_default = {
  $id: "urn:nexus:schema:visual-evidence",
  title: "Visual evidence receipt",
  description: "Hash-locked visual verification receipt tying a locked design target, implementation source files, and captured live renders to deterministic SHA-256 digests and declared check outcomes.",
  type: "object",
  additionalProperties: false,
  required: ["version", "capturedAt", "sources", "captures"],
  properties: {
    version: { const: 1, description: "Schema version (always 1)." },
    capturedAt: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the live renders and source hashes were captured (ISO 8601 UTC)." },
    summary: { type: "string", minLength: 1, maxLength: 300, description: "Optional short summary of the verification pass." },
    target: { $ref: "#/definitions/evidenceFile", description: "Optional locked design target artifact (repo-relative path + SHA-256)." },
    sources: {
      type: "array",
      minItems: 1,
      maxItems: 200,
      items: { $ref: "#/definitions/evidenceFile" },
      description: "Implementation source, style, token, and asset files hashed at capture time."
    },
    captures: {
      type: "array",
      minItems: 1,
      maxItems: 50,
      items: { $ref: "#/definitions/evidenceCapture" },
      description: "Captured live-build render files (.png, .jpg, .jpeg, .webp, or frozen .html) hashed at capture time."
    },
    checks: {
      type: "array",
      maxItems: 100,
      items: { $ref: "#/definitions/evidenceCheck" },
      description: "Optional declared visual, interaction, and motion verification checks."
    }
  },
  definitions: {
    sha256: {
      type: "string",
      title: "SHA-256 hex digest",
      pattern: "^[0-9a-f]{64}$"
    },
    evidenceFile: {
      type: "object",
      additionalProperties: false,
      required: ["path", "sha256"],
      properties: {
        path: { type: "string", minLength: 1, maxLength: 300, description: "Repo-relative POSIX path to the hashed file." },
        sha256: { $ref: "#/definitions/sha256", description: "Lowercase 64-character hex SHA-256 digest of the file bytes at capture time." },
        label: { type: "string", minLength: 1, maxLength: 80, description: "Optional human-readable label." }
      }
    },
    evidenceCapture: {
      type: "object",
      additionalProperties: false,
      required: ["path", "sha256"],
      properties: {
        path: { type: "string", minLength: 1, maxLength: 300, description: "Repo-relative POSIX path to the captured render." },
        sha256: { $ref: "#/definitions/sha256", description: "Lowercase 64-character hex SHA-256 digest of the capture bytes." },
        label: { type: "string", minLength: 1, maxLength: 80, description: "Optional capture label (e.g. 'Desktop 1440 Light')." },
        viewport: { type: "string", minLength: 1, maxLength: 32, description: "Optional viewport tag (e.g. '1440x900', '375x812')." },
        theme: { type: "string", enum: ["light", "dark"], description: "Optional theme captured." },
        route: { type: "string", minLength: 1, maxLength: 160, description: "Optional app route or state identifier." }
      }
    },
    evidenceCheck: {
      type: "object",
      additionalProperties: false,
      required: ["id", "kind", "status"],
      properties: {
        id: { type: "string", minLength: 1, maxLength: 64, description: "Short stable check identifier." },
        kind: { type: "string", enum: ["visual", "interaction", "motion"], description: "Verification check category." },
        status: { type: "string", enum: ["pass", "fail", "blocked", "skipped"], description: "Observed check outcome; blocked checks are never coerced to pass." },
        label: { type: "string", minLength: 1, maxLength: 120, description: "Optional human-readable check title." },
        note: { type: "string", minLength: 1, maxLength: 400, description: "Outcome detail (required when status is fail or blocked)." }
      },
      allOf: [
        {
          if: { properties: { status: { enum: ["fail", "blocked"] } }, required: ["status"] },
          then: { required: ["note"] }
        }
      ]
    }
  }
};

// schemas/design-critic.schema.json
var design_critic_schema_default = {
  $id: "urn:nexus:schema:design-critic",
  title: "Unanchored design critic findings",
  description: "Structured unanchored review pass recorded beside visual-evidence.json. Strictly read-only in the Cockpit; never grants approval or wall permits.",
  type: "object",
  additionalProperties: false,
  required: ["version", "reviewedAt", "disposition", "summary", "axes", "findings", "keep"],
  properties: {
    version: { const: 1, description: "Schema version (always 1)." },
    reviewedAt: { $ref: "urn:nexus:schema:defs#/definitions/time", description: "When the unanchored Critic pass completed (ISO 8601 UTC)." },
    disposition: {
      type: "string",
      enum: ["recapture", "rebuild", "fix", "ship"],
      description: "Mechanical Critic recommendation (never substitutes for user gate approval)."
    },
    summary: { type: "string", minLength: 1, maxLength: 500, description: "Concise overall verdict from inspecting the renders." },
    evidenceSha256: {
      type: "string",
      pattern: "^[0-9a-f]{64}$",
      description: "Optional SHA-256 digest of visual-evidence.json inspected by this Critic pass, used to detect stale critiques after new captures."
    },
    axes: {
      type: "object",
      additionalProperties: false,
      required: ["type", "material", "ground"],
      description: "Core Beat 4 craft fidelity rows.",
      properties: {
        type: { $ref: "#/definitions/axisRow" },
        material: { $ref: "#/definitions/axisRow" },
        ground: { $ref: "#/definitions/axisRow" }
      }
    },
    findings: {
      type: "array",
      maxItems: 100,
      items: { $ref: "#/definitions/criticFinding" },
      description: "Nielsen 0-4 severity findings from the Critic pass."
    },
    keep: {
      type: "array",
      maxItems: 30,
      items: { $ref: "#/definitions/keepStrength" },
      description: "Named strengths to protect during polish passes (Lerman CRP)."
    }
  },
  definitions: {
    axisRow: {
      type: "object",
      additionalProperties: false,
      required: ["status", "note"],
      properties: {
        status: { type: "string", enum: ["pass", "drift", "fail", "blocked"], description: "Axis conformance state." },
        note: { type: "string", minLength: 1, maxLength: 300, description: "Specific observation for this axis." }
      }
    },
    criticFinding: {
      type: "object",
      additionalProperties: false,
      required: ["id", "severity", "category", "title", "detail"],
      properties: {
        id: { type: "string", minLength: 1, maxLength: 64, description: "Short finding identifier." },
        severity: { type: "integer", minimum: 0, maximum: 4, description: "Nielsen severity scale: 0 note, 1 cosmetic, 2 minor, 3 major, 4 catastrophic." },
        category: {
          type: "string",
          enum: ["type", "material", "ground", "layout", "interaction", "accessibility", "data", "plate", "other"],
          description: "Defect domain."
        },
        title: { type: "string", minLength: 1, maxLength: 120, description: "Short finding headline." },
        detail: { type: "string", minLength: 1, maxLength: 500, description: "Observed visual or functional evidence." },
        target: { type: "string", minLength: 1, maxLength: 300, description: "Optional capture, element, or file path referenced." }
      }
    },
    keepStrength: {
      type: "object",
      additionalProperties: false,
      required: ["title"],
      properties: {
        title: { type: "string", minLength: 1, maxLength: 120, description: "Strength that must be preserved across fix rounds." },
        detail: { type: "string", minLength: 1, maxLength: 300, description: "Optional explanation of why it works." }
      }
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
  "obsidian-pins": obsidian_pins_schema_default,
  "change-queue": change_queue_schema_default,
  "design-feedback": design_feedback_schema_default,
  "visual-evidence": visual_evidence_schema_default,
  "design-critic": design_critic_schema_default
};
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
    "obsidian-pins": ajv.compile(SCHEMA_FILES["obsidian-pins"]),
    "change-queue": ajv.compile(SCHEMA_FILES["change-queue"]),
    "design-feedback": ajv.compile(SCHEMA_FILES["design-feedback"]),
    "visual-evidence": ajv.compile(SCHEMA_FILES["visual-evidence"]),
    "design-critic": ajv.compile(SCHEMA_FILES["design-critic"])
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
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync, readdirSync, statSync, rmSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";

// core/errors.ts
var NexusError = class extends Error {
  status;
  constructor(message, status = 400) {
    super(message);
    this.name = "NexusError";
    this.status = status;
  }
};

// core/store.ts
function stripBom(text) {
  return text.replace(/^\uFEFF/, "");
}
function readJson(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (e) {
    throw new NexusError(`${basename(file)} cannot be read: ${e.message}`, 404);
  }
  try {
    return JSON.parse(stripBom(text));
  } catch (e) {
    throw new NexusError(`${basename(file)} is not valid JSON: ${e.message}`);
  }
}

// core/config.ts
var CONFIG_FILE = ".nexus/config.json";
var KNOWN_KEYS = /* @__PURE__ */ new Set(["staticRules", "protect", "harnesses", "auditIgnore", "designReferences", "designCanon"]);
var DESIGN_CANON_SLOTS = ["kit", "tokens", "plates"];
function isUnsafeRepoRelPath(p) {
  return /(^|[\\/])\.\.([\\/]|$)/.test(p) || isAbsolute(p) || /^[a-zA-Z]:/.test(p) || /^[/\\]/.test(p) || /^~[/\\]/.test(p);
}
function readConfig(root) {
  const empty = { staticRules: [], protect: [] };
  const file = join2(root, CONFIG_FILE);
  if (!existsSync2(file)) return { config: empty, problem: null };
  try {
    const data = readJson(file);
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      return { config: empty, problem: "config must be a JSON object" };
    }
    const raw = data;
    const problems = [];
    const unknown = Object.keys(raw).filter((k) => !KNOWN_KEYS.has(k));
    if (unknown.length) problems.push(`unknown config key(s): ${unknown.join(", ")} (ignored)`);
    let staticRules = [];
    if ("staticRules" in raw) {
      const errs = validate("config", { staticRules: raw["staticRules"] });
      if (errs.length) problems.push(...errs);
      else staticRules = raw["staticRules"];
    }
    let protect = [];
    if ("protect" in raw) {
      const errs = validate("config", { protect: raw["protect"] });
      if (errs.length) problems.push(...errs);
      else {
        const list = raw["protect"];
        const dotted = list.filter((p) => /(^|[\\/])\.\.([\\/]|$)/.test(p));
        protect = list.filter((p) => !dotted.includes(p));
        for (const p of dotted) problems.push(`protect entries can't contain .. (${p}); it is ignored`);
      }
    }
    let harnesses;
    if ("harnesses" in raw) {
      const errs = validate("config", { harnesses: raw["harnesses"] });
      if (errs.length) problems.push(...errs);
      else harnesses = raw["harnesses"];
    }
    let auditIgnore;
    if ("auditIgnore" in raw) {
      const errs = validate("config", { auditIgnore: raw["auditIgnore"] });
      if (errs.length) problems.push(...errs);
      else {
        const list = raw["auditIgnore"];
        const dotted = list.filter((p) => /(^|[\\/])\.\.([\\/]|$)/.test(p));
        auditIgnore = list.filter((p) => !dotted.includes(p));
        for (const p of dotted) problems.push(`auditIgnore entries can't contain .. (${p}); it is ignored`);
      }
    }
    let designReferences;
    if ("designReferences" in raw) {
      const errs = validate("config", { designReferences: raw["designReferences"] });
      if (errs.length) problems.push(...errs);
      else {
        const list = raw["designReferences"];
        const unsafe = list.filter((p) => isUnsafeRepoRelPath(p));
        designReferences = list.filter((p) => !unsafe.includes(p));
        for (const p of unsafe) problems.push(`designReferences entries must stay inside the repo (${p}); it is ignored`);
      }
    }
    let designCanon;
    const rejectedDesignCanon = /* @__PURE__ */ new Set();
    if ("designCanon" in raw) {
      const dcRaw = raw["designCanon"];
      if (typeof dcRaw === "object" && dcRaw !== null && !Array.isArray(dcRaw)) {
        const rec = dcRaw;
        const unknownSlots = Object.keys(rec).filter((k) => !DESIGN_CANON_SLOTS.includes(k));
        if (unknownSlots.length) {
          problems.push(`unknown designCanon key(s): ${unknownSlots.join(", ")} (ignored)`);
        }
        const clean = {};
        for (const slot of DESIGN_CANON_SLOTS) {
          if (!(slot in rec)) continue;
          const slotErrs = validate("config", { designCanon: { [slot]: rec[slot] } });
          if (slotErrs.length) {
            problems.push(...slotErrs);
            rejectedDesignCanon.add(slot);
            continue;
          }
          const val = rec[slot];
          if (!val.trim() || isUnsafeRepoRelPath(val)) {
            problems.push(`designCanon.${slot} must stay inside the repo (${val}); it is ignored`);
            rejectedDesignCanon.add(slot);
          } else {
            clean[slot] = val;
          }
        }
        if (Object.keys(clean).length > 0) designCanon = clean;
      } else {
        const errs = validate("config", { designCanon: dcRaw });
        if (errs.length) problems.push(...errs);
        for (const slot of DESIGN_CANON_SLOTS) rejectedDesignCanon.add(slot);
      }
    }
    const config = {
      staticRules,
      protect,
      ...harnesses !== void 0 ? { harnesses } : {},
      ...auditIgnore !== void 0 ? { auditIgnore } : {},
      ...designReferences !== void 0 ? { designReferences } : {},
      ...designCanon !== void 0 ? { designCanon } : {}
    };
    return {
      config,
      problem: problems.length ? problems.join("; ") : null,
      ...rejectedDesignCanon.size > 0 ? { rejectedDesignCanon } : {}
    };
  } catch (e) {
    return { config: empty, problem: e.message };
  }
}

// core/lifecycle.ts
import { cpSync, existsSync as existsSync5, mkdirSync as mkdirSync3, readdirSync as readdirSync4, readFileSync as readFileSync3, renameSync as renameSync2, rmSync as rmSync2 } from "node:fs";
import { join as join5 } from "node:path";

// core/answers.ts
function checkAnswers(request, answers) {
  const out = [];
  if (answers.gate !== request.name) out.push(`answers are for gate "${answers.gate}", not "${request.name}"`);
  const isMarked = request.type === "mark-list" || request.type === "review" || request.type === "maintain";
  if (answers.notes && Object.keys(answers.notes).length) {
    if (!isMarked) out.push("row notes are only for mark-list, review and maintain gates");
    else {
      const rows = (request.items ?? []).map((i) => i.name);
      const unknown = Object.keys(answers.notes).filter((n) => !rows.includes(n));
      if (unknown.length) out.push(`notes for rows that are not in the gate: ${unknown.join(", ")}`);
    }
  }
  if (request.type !== "concept-pick" && (answers.choices !== void 0 || answers.none !== void 0)) {
    out.push("choices and none are only for concept-pick gates");
  }
  if (answers.pins !== void 0) {
    if (request.type !== "concept-pick") {
      out.push("pins are only for concept-pick gates");
    } else if (answers.pins.length > 0) {
      const pages = new Set((request.options ?? []).map((o) => o.page));
      const unknown = [...new Set(answers.pins.map((p) => p.page).filter((page) => !pages.has(page)))];
      if (unknown.length) out.push(`pins reference pages that are not in the gate: ${unknown.join(", ")}`);
    }
  }
  if (isMarked) {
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

// core/build.ts
import { existsSync as existsSync4, mkdirSync as mkdirSync2, readdirSync as readdirSync3, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";

// core/names.ts
var NAME_PATTERN = "^(?=.*[a-z]{3})[a-z][a-z0-9]*(?:-[a-z0-9]+)*$";
var NAME_RE = new RegExp(NAME_PATTERN, "u");
function isReadableName(value) {
  return typeof value === "string" && value.length <= 64 && NAME_RE.test(value);
}
function finishGatePattern(phase, ending = "") {
  const escaped = phase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^finish-${escaped}(?:-(?:[2-9]|[1-9][0-9]+))?${ending}$`);
}
function pauseGatePattern(phase, ending = "") {
  const escaped = phase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^pause-${escaped}-([1-9][0-9]*)${ending}$`);
}

// core/paths.ts
import { existsSync as existsSync3, statSync as statSync2, readdirSync as readdirSync2 } from "node:fs";
import { dirname as dirname3, join as join4 } from "node:path";

// core/fs-guard.ts
import { lstatSync, readlinkSync, realpathSync } from "node:fs";
import { basename as basename2, dirname as dirname2, join as join3, parse, relative as relative2, resolve, sep as sep2 } from "node:path";
var fold = (p, platform = process.platform) => platform === "win32" ? p.toLowerCase() : p;
var isInside = (parent, child, platform = process.platform) => {
  const p = fold(parent, platform);
  const c = fold(child, platform);
  return c === p || c.startsWith(p.endsWith(sep2) ? p : p + sep2);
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
  for (const seg of relative2(base, full).split(sep2).filter(Boolean)) {
    cur = join3(cur, seg);
    let link;
    let parent;
    try {
      if (!lstatSync(cur).isSymbolicLink()) continue;
      link = readlinkSync(cur);
      if (!linkTextAllowed(link, drive)) return { why: "outside" };
      parent = realpathSync.native(dirname2(cur));
    } catch (e) {
      if (absent(e)) return null;
      return { why: "unchecked", code: fsCode(e) ?? "unreadable" };
    }
    const key = fold(`${parent}${sep2}${basename2(cur)}`);
    if (seen.has(key)) continue;
    seen.add(key);
    const target = resolve(parent, link);
    const inner = linkRefusal(parse(target).root, target, drive, seen, depth + 1);
    if (inner !== null) return inner;
  }
  return null;
}

// core/paths.ts
var BUILD_DIR = ".build";
function isDir(p) {
  return existsSync3(p) && statSync2(p).isDirectory();
}
function findBuildRoot(start) {
  let dir = start;
  for (; ; ) {
    if (isDir(join4(dir, BUILD_DIR))) return dir;
    const parent = dirname3(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
function buildPath(root, name, ...parts) {
  return join4(root, BUILD_DIR, name, ...parts);
}
function listBuilds(root) {
  const dir = join4(root, BUILD_DIR);
  if (linkRefusal(root, dir) !== null || !isDir(dir)) return [];
  return readdirSync2(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name).sort();
}

// core/build.ts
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

// core/gates.ts
function gatePath(root, build, gate, answers = false) {
  return buildPath(root, build, "gates", `${gate}${answers ? ".answers" : ""}.json`);
}
function isGateRequestFile(file) {
  return file.endsWith(".json") && !file.endsWith(".answers.json") && !file.endsWith(".resumed.json");
}

// core/lifecycle.ts
var ANSWERS_FILE = ".answers.json";
var ANSWERS_ENDING = "\\.answers\\.json";
var RESUMED_FILE = ".resumed.json";
function readRaw(file) {
  const data = JSON.parse(stripBom(readFileSync3(file, "utf8")));
  return typeof data === "object" && data !== null && !Array.isArray(data) ? data : null;
}
function rawPaused(root, name, build) {
  if (!build || build["stage"] === "close-out") return false;
  const paused = build["paused"];
  if (typeof paused !== "object" || paused === null || Array.isArray(paused)) return false;
  const gate = paused["gate"];
  const at = paused["at"];
  if (typeof gate !== "string" || typeof at !== "string") return false;
  const phase = build["phase"] ?? name;
  if (!isReadableName(phase) || !pauseGatePattern(phase).test(gate)) return false;
  const gates = join5(root, BUILD_DIR, name, "gates");
  if (existsSync5(join5(gates, `${gate}${RESUMED_FILE}`))) return false;
  const request = readRaw(join5(gates, `${gate}.json`));
  if (request?.["type"] !== "approve" || request["step"] !== void 0 || request["permit"] !== void 0) return false;
  const answers = readRaw(join5(gates, `${gate}${ANSWERS_FILE}`));
  return answers?.["gate"] === gate && answers["decision"] === "approve";
}
function rawFinished(root, name, build) {
  if (build?.["stage"] !== "close-out") return false;
  const phase = build["phase"] ?? name;
  if (!isReadableName(phase)) return false;
  const gates = join5(root, BUILD_DIR, name, "gates");
  const pattern = finishGatePattern(phase, ANSWERS_ENDING);
  return readdirSync4(gates).some((file) => {
    if (!pattern.test(file)) return false;
    const answers = readRaw(join5(gates, file));
    return answers?.["gate"] === file.slice(0, -ANSWERS_FILE.length) && answers["decision"] === "approve";
  });
}
function activeBuilds(root) {
  return listBuilds(root).filter((name) => {
    try {
      const build = readRaw(join5(root, BUILD_DIR, name, "build.json"));
      if (rawFinished(root, name, build)) return false;
      if (rawPaused(root, name, build)) return false;
      return true;
    } catch {
      return true;
    }
  });
}

// core/permits.ts
import { existsSync as existsSync7, readdirSync as readdirSync5 } from "node:fs";

// core/review-files.ts
import { existsSync as existsSync6, statSync as statSync3 } from "node:fs";
import { dirname as dirname4, join as join6 } from "node:path";
var REVIEWS_DIR = [".nexus", "reviews"];
var REVIEW_INDEX = "index.json";
function reviewsDir(root) {
  return join6(root, ...REVIEWS_DIR);
}
function findReviewsRoot(start) {
  for (let dir = start; ; ) {
    try {
      if (statSync3(reviewsDir(dir)).isDirectory()) return dir;
    } catch {
    }
    const parent = dirname4(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
function reviewPath(root, name, answers = false) {
  return join6(reviewsDir(root), `${name}${answers ? ".answers" : ""}.json`);
}
function readReviewIndex(root) {
  const file = join6(reviewsDir(root), REVIEW_INDEX);
  if (!existsSync6(file)) return {};
  const data = readJson(file);
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new NexusError(".nexus/reviews/index.json is invalid: not an object");
  const out = {};
  for (const [name, value] of Object.entries(data)) {
    if (!isReadableName(name)) throw new NexusError(`.nexus/reviews/index.json is invalid: "${name}" is not a review name`);
    const v = typeof value === "object" && value !== null ? value : null;
    const opened = v?.["opened"];
    const read = v?.["read"];
    if (typeof opened !== "string" || !(typeof read === "string" || read === null)) throw new NexusError(`.nexus/reviews/index.json is invalid at "${name}"`);
    out[name] = { opened, read };
  }
  return out;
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
    if (!existsSync7(dir)) continue;
    let reads;
    try {
      reads = Object.fromEntries(Object.entries(readBuild(root, build).gates).map(([k, v]) => [k, v.read]));
    } catch {
      continue;
    }
    let files;
    try {
      files = readdirSync5(dir);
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
      const read = reads[gate] ?? null;
      if (read !== null && Date.parse(read) >= submitted) continue;
      const until = submitted + PERMIT_MINUTES * 6e4;
      if (now.getTime() >= until) continue;
      out.push({ build, gate, target: answers.permit.target, change: answers.permit.change, until: new Date(until).toISOString() });
    }
  }
  out.push(...reviewPermits(root, now));
  return out;
}
function own(record, key) {
  return record && Object.hasOwn(record, key) ? record[key] : void 0;
}
function reviewPermits(root, now) {
  const dir = reviewsDir(root);
  if (!existsSync7(dir)) return [];
  let index;
  try {
    index = readReviewIndex(root);
  } catch {
    return [];
  }
  let files;
  try {
    files = readdirSync5(dir);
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
      if (mark !== "revise" && mark !== "declined") continue;
      const change = mark === "declined" ? `Remove (review "${name}", row ${row.name})` : `Revise: ${own(answers.notes, row.name) ?? "see the row"} (review "${name}", row ${row.name})`;
      for (const target of own(answers.targets, row.name) ?? []) out.push({ build: "", gate: `review:${name}`, target, change, until: new Date(until).toISOString() });
    }
  }
  return out;
}

// core/concept-pages.ts
import { existsSync as existsSync8, readdirSync as readdirSync6, readFileSync as readFileSync4 } from "node:fs";
import { join as join7 } from "node:path";
function requests(root, build) {
  const dir = join7(root, BUILD_DIR, build, "gates");
  if (!existsSync8(dir)) return [];
  const out = [];
  let files;
  try {
    files = readdirSync6(dir);
  } catch (e) {
    throw new NexusError(`Can't read ${dir}: ${e.message}`);
  }
  for (const f of files) {
    if (!isGateRequestFile(f)) continue;
    try {
      const r = JSON.parse(readFileSync4(join7(dir, f), "utf8"));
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
  { pattern: ".build/*/gates/pause-*.resumed.json", kind: "answers", base: "root" },
  { pattern: ".build/*/change-queue.json", kind: "answers", base: "root" },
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
var isAbsolute2 = (p) => /^[a-zA-Z]:\//.test(p) || p.startsWith("/");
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
function stripQuotes(raw) {
  let p = raw;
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
function normalizePath(raw, ctx) {
  let p = stripQuotes(raw).replace(/\\/g, "/");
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
    const relative3 = /^([a-zA-Z]):(?!\/)/.exec(p);
    if (relative3?.[1]) {
      const drive = relative3[1].toLowerCase();
      const rest = p.slice(2);
      p = drive === cwdDrive(ctx) ? `${normalizePath(ctx.cwd, { ...ctx, cwd: "/" })}/${rest}` : `${drive}:/${rest}`;
    }
  }
  if (!isAbsolute2(p)) p = `${normalizePath(ctx.cwd, { ...ctx, cwd: "/" })}/${p}`;
  if (ctx.win) p = p.split("/").map((s) => s === "." || s === ".." ? s : s.replace(/[. ]+$/, "")).join("/");
  p = posix.normalize(p);
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return ctx.fold ?? ctx.win ? p.toLowerCase() : p;
}
function pathReadings(raw, ctx) {
  const first = normalizePath(raw, ctx);
  const bare = stripQuotes(raw).replace(/\\/g, "/");
  const drive = ctx.win ? cwdDrive(ctx) : null;
  if (!drive || !/^\/[a-zA-Z]\//.test(bare)) return [first];
  const second = normalizePath(`${drive}:${bare}`, ctx);
  return second === first ? [first] : [first, second];
}
function unmappable(raw) {
  return /^\/\/[?.]\/(?:globalroot|volume\{)/i.test(stripQuotes(raw).replace(/\\/g, "/"));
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
  return protect.map((raw) => {
    const p = raw.replace(/\\/g, "/");
    if (p.startsWith("~/")) return { pattern: p.slice(2), kind: "rules", base: "home" };
    if (isAbsolute2(p)) return { pattern: p, kind: "rules", base: "absolute" };
    return { pattern: p.replace(/^\.\//, ""), kind: "rules", base: "root" };
  });
}
var HAS_DOTDOT = /(^|\/)\.\.(\/|$)/;
var DEFAULT_LITERALS = new Set(
  DEFAULT_TARGETS.filter((t) => !/[*?[\]]/.test(t.pattern)).map((t) => t.pattern.replace(/^\.\//, "").toLowerCase())
);
function staticRuleTargets(staticRules) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of staticRules) {
    const p = raw.trim().replace(/\\/g, "/");
    if (!p || p.startsWith("~/") || isAbsolute2(p) || /^[a-zA-Z]:/.test(p) || HAS_DOTDOT.test(p)) continue;
    const clean = posix.normalize(p).replace(/^\.\//, "");
    if (!clean || clean === "." || clean === ".." || HAS_DOTDOT.test(clean)) continue;
    const key = clean.toLowerCase();
    if (DEFAULT_LITERALS.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push({ pattern: escapeGlob(clean), kind: "rules", base: "root" });
  }
  return out;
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
function closingParen(line, open) {
  let depth = 0;
  let quote = null;
  for (let j = open; j < line.length; j++) {
    const c = line[j];
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return j;
  }
  return line.length;
}
function splitCommands(line) {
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
  for (let i = 0; i < line.length; i++) {
    const c = line[i] ?? "";
    if (quote) {
      if (c === quote) quote = null;
      else if (quote === '"' && c === "$" && line[i + 1] === "(") {
        const end = closingParen(line, i + 1);
        substitute(line.slice(i + 2, end));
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
      if (line[i + 1] === ">") {
        i++;
        words.push(">>");
      } else {
        words.push(">");
        if (line[i + 1] === "|") i++;
      }
      if (line[i + 1] === "&") {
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
    if (c === "&" && line[i + 1] === ">") {
      endWord();
      word = "&";
      inWord = true;
      continue;
    }
    if (c === "$" && line[i + 1] === "(") {
      const end = closingParen(line, i + 1);
      substitute(line.slice(i + 2, end));
      i = end;
      continue;
    }
    if (c === "`") {
      const close = line.indexOf("`", i + 1);
      const end = close < 0 ? line.length : close;
      substitute(line.slice(i + 1, end));
      i = end;
      continue;
    }
    if (c === "(" && !inWord && words.length > 0) {
      const end = closingParen(line, i);
      substitute(line.slice(i + 1, end));
      i = end;
      continue;
    }
    const standsAlone = !inWord && /^\s?$/.test(line[i + 1] ?? "");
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
function under(dir, path) {
  return dir === null || anchored(path) ? path : `${dir}/${path}`;
}
function rebase(p, dir) {
  if (dir === null) return p;
  if ("copy" in p) return { copy: { ...p.copy, sources: p.copy.sources.map((s) => under(dir, s)), dest: under(dir, p.copy.dest) } };
  return { path: under(dir, p.path), removes: p.removes };
}
function writeTargets(line, depth, start) {
  const targets = [];
  const subshell = /[(`]/.test(line);
  let dir = start;
  const stack = [];
  const add = (found) => {
    for (const p of found) {
      if (subshell && dir !== start) targets.push(rebase(p, start));
      targets.push(rebase(p, dir));
    }
  };
  for (const words of splitCommands(line)) {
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
    add(redirects);
    const { k, replace } = commandStart(rest);
    const cmd = basenameOf(rest[k] ?? "");
    const args = rest.slice(k + 1).map((a) => replace ? a.split(replace).join(UNKNOWN) : a);
    if (CD.has(cmd) || PUSHD.has(cmd)) {
      const operands = positional(args.filter((a) => a.toLowerCase() !== "/d"), POWERSHELL_VALUE_PARAMS);
      const target = optionValue(args, ["-path", "-literalpath"]) ?? (operands.length === 1 ? operands[0] : void 0);
      if (PUSHD.has(cmd)) stack.push(dir);
      dir = args.includes("-") || target === void 0 ? UNKNOWN : under(dir, target);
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
    add(commandTargets(cmd, args));
  }
  return targets;
}
function assignedNames(line) {
  const out = /* @__PURE__ */ new Set();
  const patterns = [
    /(?:^|[\s;&|(])(?:export\s+|local\s+|declare\s+(?:-\w+\s+)*)?([A-Za-z_]\w*)=/g,
    /\$(?:env:)?([A-Za-z_]\w*)\s*=(?!=)/gi,
    /\bfor\s+([A-Za-z_]\w*)\s+in\b/g,
    /\bforeach\s*\(\s*\$([A-Za-z_]\w*)/gi,
    /\bread\s+(?:-\w+\s+)*([A-Za-z_]\w*)/g,
    /\bset\s+([A-Za-z_]\w*)=/gi
  ];
  for (const re of patterns) for (const m of line.matchAll(re)) if (m[1]) out.add(m[1].toLowerCase());
  if (/\b(?:cd|chdir|pushd|popd|set-location|push-location|pop-location|sl)\b/i.test(line)) out.add("pwd");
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
function landings(copy, resolve2, opts) {
  const dest = resolve2(copy.dest);
  const into = copy.folder || dest.includes(UNKNOWN) || (opts.isFolder?.(dest) ?? false);
  const paths = /* @__PURE__ */ new Set();
  for (const raw of copy.sources) {
    const source = resolve2(raw);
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
function shellWrites(line, opts = {}) {
  const assigned = assignedNames(line);
  const resolve2 = (p) => resolveVariables(p, opts, assigned);
  const out = [];
  for (const p of writeTargets(line, 0, null)) {
    if ("copy" in p) out.push(...landings(p.copy, resolve2, opts));
    else out.push({ path: resolve2(p.path), removes: p.removes });
  }
  return out;
}
var HTTP_CLIENT = /\b(?:curl|wget|invoke-webrequest|iwr|invoke-restmethod|irm|fetch)\b/;
var GIT_FETCH = /\bgit[ \t]+fetch\b/g;
function postsGateAnswers(line) {
  const text = line.toLowerCase();
  if (!HTTP_CLIENT.test(text.replace(GIT_FETCH, ""))) return false;
  return text.includes("nexus-token") || (text.includes("/gates/") || text.includes("/reviews/")) && text.includes("/answers");
}

// hooks/guard.ts
var FILE_FIELDS = { Write: "file_path", Edit: "file_path", MultiEdit: "file_path", NotebookEdit: "notebook_path" };
var SHELL_TOOLS = /* @__PURE__ */ new Set(["Bash", "PowerShell", "Monitor"]);
var ALWAYS_WALLED_BUILD = DEFAULT_TARGETS.filter(
  (t) => (t.kind === "answers" || t.pattern === `${BUILD_DIR}/*/build.json`) && t.pattern.startsWith(`${BUILD_DIR}/`)
);
function isFolder(path) {
  try {
    return statSync4(path).isDirectory();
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
    ...["claude.md", "agents.md", ".claude/", "memory/", ".answers.json", ".resumed.json", "change-queue.json", "build.json", "plan.json", "docs/superpowers", ".nexus/"],
    ...DEFAULT_TARGETS.map((t) => longestLiteral(t.pattern))
  ])
];
function fallbackTargets(cwd) {
  const out = [...FALLBACK];
  try {
    const root = typeof cwd === "string" && cwd ? findBuildRoot(cwd) : null;
    if (!root) return out;
    const config = JSON.parse(stripBom(readFileSync5(join8(root, CONFIG_FILE), "utf8")));
    const protect = typeof config === "object" && config !== null ? config["protect"] : null;
    if (Array.isArray(protect)) {
      for (const entry of protect) {
        const literal = typeof entry === "string" ? literalOf(entry) : "";
        if (literal) out.push(literal);
      }
    }
    const staticRules = typeof config === "object" && config !== null ? config["staticRules"] : null;
    if (Array.isArray(staticRules)) {
      for (const target of staticRuleTargets(staticRules.filter((x) => typeof x === "string"))) {
        const literal = target.pattern.replace(/\\([*?[\]\\])/g, "$1").toLowerCase();
        if (/[a-z0-9]/.test(literal)) out.push(literal);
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
function unknownTail(raw, fold2) {
  const segments = raw.replace(/\\/g, "/").split("/");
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
    if (existsSync9(join8(folder, BUILD_DIR))) out.push(folder);
    for (const e of readdirSync7(folder, { withFileTypes: true })) {
      if (e.isDirectory() && existsSync9(join8(folder, e.name, BUILD_DIR))) out.push(join8(folder, e.name));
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
    const up = dirname5(r);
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
  const prefix = normalizePath(join8(root, BUILD_DIR), { ...ctx, cwd: "/" }) + "/";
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
    const target = normalizePath(join8(root, BUILD_DIR, build, p.page), { ...ctx, cwd: "/" });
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
      entries = readdirSync7(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    for (const e of entries) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      out.push(path);
      if (out.length > cap) return false;
      if (e.isDirectory() && !walk(join8(dir, e.name), path)) return false;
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
        names = readdirSync7(base === "" ? "/" : /^[a-zA-Z]:$/.test(base) ? `${base}/` : base);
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
var reviewDeleteReason = (raw) => `Deleting ${raw} would remove the repo's reviews and their answers. Remove only a review's request file, if you mean to withdraw it.`;
var unlistedReason = (folder) => `nexus can't list the files this copies into ${folder}, and they could place review answers. ${REVIEW_REASON}`;
function unlistedFolder(raw) {
  return /^(.*)[\\/]\u0000\/\u0000$/s.exec(raw)?.[1] ?? null;
}
function unknownReviewPath(raw, mentionsNexus) {
  const seen = raw.replace(/\\/g, "/").toLowerCase();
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
    const line = input.command.toLowerCase();
    if (line.includes("/reviews/") && line.includes("/answers") || findReviewsRoot(ctx.cwd) !== null) {
      return deny("Only the user answers reviews, in the cockpit's Repo view. Never post answers or read the page token yourself: tell the user the review is waiting.");
    }
  }
  const mentionsNexus = input.command?.toLowerCase().replace(/\\/g, "/").includes(".nexus") ?? false;
  const reviewsRoot = findReviewsRoot(ctx.cwd);
  const holding = reviewsRoot === null ? null : normalizePath(reviewsRoot, { ...ctx, cwd: "/" });
  const globs = globsFor(ctx, input.dots ?? true, [reviewsRoot]);
  const holds = (path) => holding !== null && (holding === path || holding.startsWith(path === "/" ? "/" : path + "/")) || isFolder(join8(path, ...REVIEWS_DIR));
  const reaches = (path) => holds(path) || REVIEW_FOLDER.test(path.toLowerCase()) || REVIEW_INSIDE.test(path.toLowerCase());
  const queue = [...input.writes];
  for (let i = 0; i < queue.length; i++) {
    const { path: raw, removes, expanded } = queue[i] ?? { path: "", removes: false };
    const unlisted = unlistedFolder(raw);
    if (unlisted !== null) {
      if (unlisted.includes(UNKNOWN)) {
        if (mentionsNexus) return deny(unlistedReason(unlisted.split(UNKNOWN).join("\u2026")));
      } else if (!unmappable(unlisted) && pathReadings(unlisted, ctx).some(reaches)) return deny(unlistedReason(unlisted));
      continue;
    }
    if (raw.includes(UNKNOWN)) {
      if (unknownReviewPath(raw, mentionsNexus)) return deny(REVIEW_REASON);
      continue;
    }
    if (unmappable(raw)) continue;
    for (const path of pathReadings(raw, ctx)) {
      const p = path.toLowerCase();
      if (REVIEW_FILE.test(p)) return deny(REVIEW_REASON);
      if (REVIEW_FOLDER.test(p)) {
        if (removes) return deny(reviewDeleteReason(raw));
        if (p.endsWith("/reviews") || !isFolder(path)) return deny(REVIEW_FOLDER_REASON);
      }
      if (globs.has(path) && !expanded) {
        if (!removes && REVIEW_INSIDE.test(p)) return deny(REVIEW_REASON);
        if (removes && REVIEW_INSIDE.test(p)) return deny(reviewDeleteReason(raw));
        const files = globs.expand(path);
        if (files === null) queue.push({ path: globs.head(path), removes: true, expanded: true });
        else queue.push(...files.map((f) => ({ path: f, removes, expanded: true })));
        continue;
      }
      if (removes && holds(path)) return deny(reviewDeleteReason(raw));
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
      const up = dirname5(r);
      r = up === r ? null : findBuildRoot(up);
    }
    const review = building ? reviewGuard({ writes, command: typeof command === "string" ? command : null, dots }, ctx) : "";
    if (review) return review;
    if (answering && (building || holdsBuild(input.cwd))) {
      return deny("Only the user answers gates, in the cockpit. Never post answers or read the page token yourself: tell the user the gate is waiting.");
    }
    const cache = /* @__PURE__ */ new Map();
    const protectedTargets = (root) => {
      const cfg = readConfig(root).config;
      return compileTargets([...DEFAULT_TARGETS, ...configTargets(cfg.protect), ...staticRuleTargets(cfg.staticRules)], { root, home: opts.home, win: opts.win, fold: fold2 });
    };
    const rawInput = rawInputOf(input.tool_input);
    const stateOf = (root) => {
      const key = normalizePath(root, { ...ctx, cwd: "/" });
      if (cache.has(key)) return cache.get(key) ?? null;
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
        cache.set(key, state2);
        return state2;
      }
      const state = active.length ? { build: active[0] ?? "this build", active, targets: protectedTargets(root), permitted, literals: [] } : null;
      cache.set(key, state);
      return state;
    };
    const deciding = (start) => {
      for (let r = start; r; ) {
        if (stateOf(r)) return r;
        const up = dirname5(r);
        r = up === r ? null : findBuildRoot(up);
      }
      return null;
    };
    const queue = [...writes];
    for (let w = 0; w < queue.length; w++) {
      const { path: raw, removes, expanded, fills } = queue[w] ?? { path: "", removes: false };
      const unlisted = unlistedFolder(raw);
      if (unlisted !== null && !unlisted.includes(UNKNOWN)) {
        queue.push({ path: unlisted, removes: false, expanded: true, fills: true });
        continue;
      }
      if (raw.includes(UNKNOWN)) {
        const root = deciding(cwdRoot);
        const state = root ? stateOf(root) : null;
        if (root && state) {
          if (unlisted !== null && fallbackTargets(root).some((f) => rawInput.includes(f))) return deny(`nexus can't tell which files ${raw.split(UNKNOWN).join("\u2026")} are, and they could be protected files during build "${state.build}". Copy named files into a named folder.`);
          const tail = unknownTail(raw, fold2);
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
            return deny(`nexus can't tell which file ${raw.split(UNKNOWN).join("\u2026")} is, and it could be a protected file during build "${state.build}". Name the path directly.`);
          }
        }
        if (!expanded) {
          const named = raw.split(UNKNOWN).join(PLACEHOLDER);
          const emptied = raw.split(/([\\/])/).map((s) => s.includes(UNKNOWN) && s !== UNKNOWN ? s.split(UNKNOWN).join("") : s.split(UNKNOWN).join(PLACEHOLDER)).join("");
          const segments = raw.split(/[\\/]/);
          const head = segments.slice(0, -1);
          const answers = segments.at(-1) === UNKNOWN ? [...head, `${UNKNOWN}.answers.json`].join("/").split(UNKNOWN).join(PLACEHOLDER) : null;
          for (const path of /* @__PURE__ */ new Set([named, emptied, ...answers ? [answers] : []])) queue.push({ path, removes, expanded: true });
        }
        continue;
      }
      if (unmappable(raw)) {
        if (building) return deny(`nexus can't tell which file ${raw} is. Name the file by its drive path.`);
        continue;
      }
      for (const path of pathReadings(raw, ctx)) {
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
              return deny(removes ? `Deleting or moving ${raw} would remove a build folder nexus can't read (${inner}). Check it before deleting.` : `${doing} ${raw} could change a build folder nexus can't read (${inner}). Copy named files instead.`);
            }
            if (active.length) return deny(removes ? `Deleting or moving ${raw} would remove the active build "${active[0] ?? ""}". Finish the build first.` : `${doing} ${raw} could change the active build "${active[0] ?? ""}". Copy named files instead.`);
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
            return deny(reason(hit.kind, state.build, raw));
          }
          const holder = takes ? matchAncestor(path, state.targets) : null;
          if (holder) {
            return deny(`${doing} ${raw} would take protected files (${holder.pattern}) with it during build "${state.build}". ${removes ? "Remove" : "Copy"} only the files you mean to.`);
          }
          const concept = conceptRefusal(r, path, takes, ctx, state.active, glob);
          if (concept) return deny(concept);
          const slashed = path.toLowerCase() + "/";
          if (state.literals.some((literal) => slashed.includes(literal) || rawInput.includes(literal))) {
            return deny(`nexus can't read the build in this repo, so it refused a write that may touch a protected file (${raw}).`);
          }
        }
        if (fileRoot && within(fileRoot)) {
          const alwaysWalled = compileTargets(ALWAYS_WALLED_BUILD, { root: fileRoot, home: opts.home, win: opts.win, fold: fold2 });
          const alwaysHit = matchTarget(path, alwaysWalled);
          if (alwaysHit) return deny(reason(alwaysHit.kind, "", raw));
          const alwaysHolder = takes ? matchAncestor(path, alwaysWalled) : null;
          if (alwaysHolder) return deny(`${doing} ${raw} would take the build's gate answers or state with it. ${reason(alwaysHolder.kind, "", raw)}`);
        }
      }
    }
    return "";
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const raw = rawInputOf(input.tool_input);
    if (typeof input.cwd === "string" && input.cwd && !holdsBuild(input.cwd)) return "";
    return fallbackTargets(input.cwd).some((f) => raw.includes(f)) ? deny(`The nexus guard failed (${msg}), so it refused a write that may touch a protected file.`) : "";
  }
}

// scripts/guard-core.ts
function runGuard2(input, opts) {
  return runGuard(typeof input === "object" && input !== null ? input : {}, opts);
}
export {
  runGuard2 as runGuard
};
