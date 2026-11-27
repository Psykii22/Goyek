export namespace annot {
	
	export class Highlight {
	    doc: string;
	    page: number;
	    x0: number;
	    y0: number;
	    x1: number;
	    y1: number;
	    text: string;
	    color: string;
	
	    static createFrom(source: any = {}) {
	        return new Highlight(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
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

}

export namespace compare {
	
	export class DocInput {
	    name: string;
	    text: string;
	
	    static createFrom(source: any = {}) {
	        return new DocInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.text = source["text"];
	    }
	}
	export class Row {
	    topic: string;
	    perDoc: string[];
	    stance: string;
	
	    static createFrom(source: any = {}) {
	        return new Row(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.topic = source["topic"];
	        this.perDoc = source["perDoc"];
	        this.stance = source["stance"];
	    }
	}
	export class Table {
	    docs: string[];
	    rows: Row[];
	
	    static createFrom(source: any = {}) {
	        return new Table(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.docs = source["docs"];
	        this.rows = this.convertValues(source["rows"], Row);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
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

}

export namespace documents {
	
	export class Info {
	    path: string;
	    name: string;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new Info(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.name = source["name"];
	        this.size = source["size"];
	    }
	}
	export class TOCEntry {
	    title: string;
	    page: number;
	    level: number;
	
	    static createFrom(source: any = {}) {
	        return new TOCEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.page = source["page"];
	        this.level = source["level"];
	    }
	}

}

export namespace evidence {
	
	export class Claim {
	    text: string;
	    page: number;
	    quote: string;
	
	    static createFrom(source: any = {}) {
	        return new Claim(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.text = source["text"];
	        this.page = source["page"];
	        this.quote = source["quote"];
	    }
	}
	export class Explanation {
	    summary: string;
	    claims: Claim[];
	    trusted: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Explanation(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.summary = source["summary"];
	        this.claims = this.convertValues(source["claims"], Claim);
	        this.trusted = source["trusted"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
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

}

export namespace extract {
	
	export class Caption {
	    kind: string;
	    label: string;
	    title: string;
	
	    static createFrom(source: any = {}) {
	        return new Caption(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.label = source["label"];
	        this.title = source["title"];
	    }
	}

}

export namespace latex {
	
	export class CompileResult {
	    ok: boolean;
	    log: string;
	    pdf: string;
	    synctex: string;
	
	    static createFrom(source: any = {}) {
	        return new CompileResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ok = source["ok"];
	        this.log = source["log"];
	        this.pdf = source["pdf"];
	        this.synctex = source["synctex"];
	    }
	}

}

export namespace latexfix {
	
	export class Diagnosis {
	    kind: string;
	    line: number;
	    message: string;
	    fix: string;
	
	    static createFrom(source: any = {}) {
	        return new Diagnosis(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.kind = source["kind"];
	        this.line = source["line"];
	        this.message = source["message"];
	        this.fix = source["fix"];
	    }
	}
	export class Proof {
	    diagnosis: Diagnosis;
	    fixed: boolean;
	    compile: latex.CompileResult;
	
	    static createFrom(source: any = {}) {
	        return new Proof(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.diagnosis = this.convertValues(source["diagnosis"], Diagnosis);
	        this.fixed = source["fixed"];
	        this.compile = this.convertValues(source["compile"], latex.CompileResult);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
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

}

export namespace library {
	
	export class Bookmark {
	    doc: string;
	    title: string;
	    page: number;
	
	    static createFrom(source: any = {}) {
	        return new Bookmark(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.doc = source["doc"];
	        this.title = source["title"];
	        this.page = source["page"];
	    }
	}
	export class Mark {
	    doc: string;
	    name: string;
	    page: number;
	    x: number;
	    y: number;
	
	    static createFrom(source: any = {}) {
	        return new Mark(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.doc = source["doc"];
	        this.name = source["name"];
	        this.page = source["page"];
	        this.x = source["x"];
	        this.y = source["y"];
	    }
	}
	export class Record {
	    path: string;
	    lastPage: number;
	    zoom: number;
	    // Go type: time
	    updatedAt: any;
	
	    static createFrom(source: any = {}) {
	        return new Record(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.lastPage = source["lastPage"];
	        this.zoom = source["zoom"];
	        this.updatedAt = this.convertValues(source["updatedAt"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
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

}

export namespace synctex {
	
	export class InverseResult {
	    file: string;
	    line: number;
	
	    static createFrom(source: any = {}) {
	        return new InverseResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.file = source["file"];
	        this.line = source["line"];
	    }
	}
	export class Result {
	    page: number;
	    x: number;
	    y: number;
	
	    static createFrom(source: any = {}) {
	        return new Result(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.page = source["page"];
	        this.x = source["x"];
	        this.y = source["y"];
	    }
	}

}

