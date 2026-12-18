declare const Is: {
    new (): {};
    a(type: string, object: unknown | ((...args: any[]) => unknown)): boolean;
    Html(object: unknown): object is HTMLElement;
    Boolean(object: unknown): object is boolean;
    String(object: unknown): object is string;
    Number(object: unknown): object is number;
    Array(object: object): object is unknown[];
    Object(object: unknown): object is object;
    Map(object: unknown): object is Map<unknown, unknown>;
    Function(object: unknown): object is ((...args: any[]) => unknown);
    RegExp(object: object): object is RegExp;
    CSSStyleRule(object: unknown): object is CSSStyleRule;
    CssPropertyRule(object: unknown): object is CSSPropertyRule;
    CSSStyleDeclaration(object: unknown): object is CSSStyleDeclaration;
};

declare const com: {
    new (): {};
};

declare function rgba(r: number, g: number, b: number, a?: number): string;
declare function rgb(r: number, g: number, b: number): string;

export { Is, com, rgba, rgb };
