export var annot;
(function (annot) {
    class Highlight {
        static createFrom(source = {}) {
            return new Highlight(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.doc = source["doc"];
            this.page = source["page"];
            this.x0 = source["x0"];
            this.y0 = source["y0"];
            this.x1 = source["x1"];
            this.y1 = source["y1"];
            this.text = source["text"];
            this.color = source["color"];
        }
    }
    annot.Highlight = Highlight;
})(annot || (annot = {}));
export var compare;
(function (compare) {
    class DocInput {
        static createFrom(source = {}) {
            return new DocInput(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.name = source["name"];
            this.text = source["text"];
        }
    }
    compare.DocInput = DocInput;
    class Row {
        static createFrom(source = {}) {
            return new Row(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.topic = source["topic"];
            this.perDoc = source["perDoc"];
            this.stance = source["stance"];
        }
    }
    compare.Row = Row;
    class Table {
        static createFrom(source = {}) {
            return new Table(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.docs = source["docs"];
            this.rows = this.convertValues(source["rows"], Row);
        }
        convertValues(a, classs, asMap = false) {
            if (!a) {
                return a;
            }
            if (a.slice && a.map) {
                return a.map(elem => this.convertValues(elem, classs));
            }
            else if ("object" === typeof a) {
                if (asMap) {
                    for (const key of Object.keys(a)) {
                        a[key] = new classs(a[key]);
                    }
                    return a;
                }
                return new classs(a);
            }
            return a;
        }
    }
    compare.Table = Table;
})(compare || (compare = {}));
export var documents;
(function (documents) {
    class Info {
        static createFrom(source = {}) {
            return new Info(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.path = source["path"];
            this.name = source["name"];
            this.size = source["size"];
        }
    }
    documents.Info = Info;
    class TOCEntry {
        static createFrom(source = {}) {
            return new TOCEntry(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.title = source["title"];
            this.page = source["page"];
            this.level = source["level"];
        }
    }
    documents.TOCEntry = TOCEntry;
})(documents || (documents = {}));
export var evidence;
(function (evidence) {
    class Claim {
        static createFrom(source = {}) {
            return new Claim(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.text = source["text"];
            this.page = source["page"];
            this.quote = source["quote"];
        }
    }
    evidence.Claim = Claim;
    class Explanation {
        static createFrom(source = {}) {
            return new Explanation(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.summary = source["summary"];
            this.claims = this.convertValues(source["claims"], Claim);
            this.trusted = source["trusted"];
        }
        convertValues(a, classs, asMap = false) {
            if (!a) {
                return a;
            }
            if (a.slice && a.map) {
                return a.map(elem => this.convertValues(elem, classs));
            }
            else if ("object" === typeof a) {
                if (asMap) {
                    for (const key of Object.keys(a)) {
                        a[key] = new classs(a[key]);
                    }
                    return a;
                }
                return new classs(a);
            }
            return a;
        }
    }
    evidence.Explanation = Explanation;
})(evidence || (evidence = {}));
export var extract;
(function (extract) {
    class Caption {
        static createFrom(source = {}) {
            return new Caption(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.kind = source["kind"];
            this.label = source["label"];
            this.title = source["title"];
        }
    }
    extract.Caption = Caption;
})(extract || (extract = {}));
export var latex;
(function (latex) {
    class CompileResult {
        static createFrom(source = {}) {
            return new CompileResult(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.ok = source["ok"];
            this.log = source["log"];
            this.pdf = source["pdf"];
            this.synctex = source["synctex"];
        }
    }
    latex.CompileResult = CompileResult;
})(latex || (latex = {}));
export var latexfix;
(function (latexfix) {
    class Diagnosis {
        static createFrom(source = {}) {
            return new Diagnosis(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.kind = source["kind"];
            this.line = source["line"];
            this.message = source["message"];
            this.fix = source["fix"];
        }
    }
    latexfix.Diagnosis = Diagnosis;
    class Proof {
        static createFrom(source = {}) {
            return new Proof(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.diagnosis = this.convertValues(source["diagnosis"], Diagnosis);
            this.fixed = source["fixed"];
            this.compile = this.convertValues(source["compile"], latex.CompileResult);
        }
        convertValues(a, classs, asMap = false) {
            if (!a) {
                return a;
            }
            if (a.slice && a.map) {
                return a.map(elem => this.convertValues(elem, classs));
            }
            else if ("object" === typeof a) {
                if (asMap) {
                    for (const key of Object.keys(a)) {
                        a[key] = new classs(a[key]);
                    }
                    return a;
                }
                return new classs(a);
            }
            return a;
        }
    }
    latexfix.Proof = Proof;
})(latexfix || (latexfix = {}));
export var library;
(function (library) {
    class Bookmark {
        static createFrom(source = {}) {
            return new Bookmark(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.doc = source["doc"];
            this.title = source["title"];
            this.page = source["page"];
        }
    }
    library.Bookmark = Bookmark;
    class Mark {
        static createFrom(source = {}) {
            return new Mark(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.doc = source["doc"];
            this.name = source["name"];
            this.page = source["page"];
            this.x = source["x"];
            this.y = source["y"];
        }
    }
    library.Mark = Mark;
    class Record {
        static createFrom(source = {}) {
            return new Record(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.path = source["path"];
            this.lastPage = source["lastPage"];
            this.zoom = source["zoom"];
            this.updatedAt = this.convertValues(source["updatedAt"], null);
        }
        convertValues(a, classs, asMap = false) {
            if (!a) {
                return a;
            }
            if (a.slice && a.map) {
                return a.map(elem => this.convertValues(elem, classs));
            }
            else if ("object" === typeof a) {
                if (asMap) {
                    for (const key of Object.keys(a)) {
                        a[key] = new classs(a[key]);
                    }
                    return a;
                }
                return new classs(a);
            }
            return a;
        }
    }
    library.Record = Record;
})(library || (library = {}));
export var synctex;
(function (synctex) {
    class InverseResult {
        static createFrom(source = {}) {
            return new InverseResult(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.file = source["file"];
            this.line = source["line"];
        }
    }
    synctex.InverseResult = InverseResult;
    class Result {
        static createFrom(source = {}) {
            return new Result(source);
        }
        constructor(source = {}) {
            if ('string' === typeof source)
                source = JSON.parse(source);
            this.page = source["page"];
            this.x = source["x"];
            this.y = source["y"];
        }
    }
    synctex.Result = Result;
})(synctex || (synctex = {}));
