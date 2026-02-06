// Consolidated logic from AdvancedProfanityFilter

// =========================================
// Constants
// =========================================
export class Constants {
    static readonly MATCH_METHODS = { EXACT: 0, PARTIAL: 1, REGEX: 2 };
    static readonly TRUE = 1;
    static readonly FALSE = 0;
    static readonly FILTER_METHODS = { SUBSTITUTE: 0, CENSOR: 1, REMOVE: 2 };
    static readonly LOGGING_LEVELS = { ERROR: 0, WARN: 1, INFO: 2, DEBUG: 3 };
}
  
  // =========================================
  // Helper
  // =========================================
  export function randomArrayElement(array: any[]): string {
    const length = array.length;
    if (length <= 1) return array[0];
    return array[Math.floor(Math.random() * length)];
  }
  
  export function upperCaseFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
  
  // =========================================
  // Word Class
  // =========================================
  export interface WordOptions {
    matchMethod?: number;
    repeat?: number;
    separators?: number;
    sub: string;
    lists?: number[];
    case?: number;
    _filterMethod?: number;
  }
  
  export class Word {
    value: string;
    matchMethod: number;
    matchRepeated: number;
    matchSeparators: number;
    sub: string;
    subs: string[];
    unicode: boolean;
    escaped: string;
    regExp: RegExp;
    _filterMethod: number;
    case?: number;
  
    private static readonly _escapeRegExp = /[\/\\^$*+?.()|[\]{}]/g;
    private static readonly _unicodeRegExp = /[^\u0000-\u00ff]/;
    private static readonly _unicodeWordBoundary = '[\\s.,\'"+!?|-]';
    static readonly emojiRegExp = /(?![*#0-9]+)[\p{Emoji}\p{Emoji_Modifier}\p{Emoji_Component}\p{Emoji_Modifier_Base}\p{Emoji_Presentation}]/gu;
    static readonly nonWordRegExp = /^\s*[^\w]+\s*$/g;
    static readonly separatorsPattern = '[-_ ]*';
    static readonly whitespaceRegExp = /^\s+$/;
  
    static escapeRegExp(str: string): string {
      return str.replace(Word._escapeRegExp, '\\$&');
    }
  
    static containsDoubleByte(str: string): boolean {
      if (!str.length) return false;
      if (str.charCodeAt(0) > 127) return true;
      return Word._unicodeRegExp.test(str);
    }
    
    static allUpperCase(string: string): boolean {
        return string.toUpperCase() === string;
    }

    static eachWordCapitalized(string: string): boolean {
        const split = string.split(/[-_ ]+/i);
        return split.every((word) => this.firstCapitalized(word));
    }

    static firstCapitalized(string: string): boolean {
        const firstChar = string.charAt(0);
        return firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase();
    }
    
    static capitalizeFirst(string: string): string {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    static capitalizeEachWord(string: string): string {
        const split = string.split(/[-_ ]+/i);
        split.forEach((word) => {
          string = string.replace(word, this.capitalizeFirst(word));
        });
        return string;
    }

    constructor(word: string, options: WordOptions, cfg: Config) {
      this.value = word;
      this.matchMethod = options.matchMethod !== undefined ? options.matchMethod : cfg.defaultWordMatchMethod;
      this.matchRepeated = options.repeat !== undefined ? options.repeat : cfg.defaultWordRepeat;
      this.matchSeparators = options.separators !== undefined ? options.separators : cfg.defaultWordSeparators;
      this.sub = options.sub || cfg.defaultSubstitution;
      this.subs = this.sub.split(cfg.wordSubSeparator);
      this._filterMethod = cfg.filterMethod;
      this.unicode = Word.containsDoubleByte(word);
      this.case = options.case;
      
      // Don't escape if it's already a Regex
      this.escaped = this.matchMethod === Constants.MATCH_METHODS.REGEX ? this.value : Word.escapeRegExp(this.value);
      this.regExp = this.buildRegExp();
    }
  
    get regexOptions(): string {
        let options = 'gi';
        if (this.unicode) {
          options += 'u';
        }
        return options;
    }

    get processedPhrase(): string {
        const isEscaped = this.escaped.includes('\\');
    
        let val = '';
        const lastCharIndex = this.escaped.length - 1;
        for (let i = 0; i < this.escaped.length; i++) {
          // If the current character is a '\', add it and then move to next character
          if (isEscaped && this.escaped[i] === '\\') {
            val += this.escaped[i];
            i++;
          }
    
          // Add the current character
          val += this.escaped[i];
    
          // Repeating characters
          if (this.matchRepeated) {
            val += '+';
          }
    
          // Character separators
          if (this.matchSeparators) {
            if (i != lastCharIndex) {
              val += Word.separatorsPattern;
            }
          }
        }
        return val;
    }

    get hasEdgePunctuation(): boolean {
        return /(^[,.'"`!@#$%^&*?:;+~_=()[\]{}<>|\\/-]|[,.'"`!@#$%^&*?:;+~_=()[\]{}<>|\\/-]$)/.test(this.value);
    }

    buildRegExp(): RegExp {
        try {
          switch (this.matchMethod) {
            case Constants.MATCH_METHODS.PARTIAL:
                // Simple partial match
                return new RegExp(this.processedPhrase, this.regexOptions);

            case Constants.MATCH_METHODS.REGEX:
              return new RegExp(this.value, this.regexOptions);

            case Constants.MATCH_METHODS.EXACT:
            default:
              // Match entire word that contains sub-string and surrounding whitespace
              if (this.unicode) {
                  // Unicode boundary workaround
                  return new RegExp(
                    `(^|${Word._unicodeWordBoundary}+)(${this.processedPhrase})(${Word._unicodeWordBoundary}+|$)`,
                    this.regexOptions,
                  );
              } else if (this.hasEdgePunctuation) {
                  // Punctuation boundary
                  return new RegExp(`(^|\\s)(${this.processedPhrase})(\\s|$)`, this.regexOptions);
              } else {
                  // Standard boundary
                  return new RegExp(`\\b${this.processedPhrase}\\b`, this.regexOptions);
              }
          }
        } catch (err: any) {
          console.error(`Failed to create RegExp for '${this.value}'`, err);
          return new RegExp(""); // Fallback
        }
    }
  }
  
  // =========================================
  // Config Class
  // =========================================
  export class Config {
    censorCharacter: string = '*';
    censorFixedLength: number = 0;
    defaultSubstitution: string = 'censored';
    defaultWordMatchMethod: number = Constants.MATCH_METHODS.EXACT;
    defaultWordRepeat: number = Constants.FALSE;
    defaultWordSeparators: number = Constants.FALSE;
    filterMethod: number = Constants.FILTER_METHODS.SUBSTITUTE;
    filterWordList: boolean = true;
    iWordAllowlist: string[] = [];
    loggingLevel: number = Constants.LOGGING_LEVELS.WARN;
    preserveCase: boolean = true;
    preserveFirst: boolean = true;
    preserveLast: boolean = false;
    showCounter: boolean = true;
    showSummary: boolean = true;
    substitutionMark: boolean = false;
    wordAllowlist: string[] = [];
    wordlistId: number = 0;
    wordlists: string[] = [];
    wordlistsEnabled: boolean = true;
    words: { [key: string]: WordOptions };
    wordSubSeparator: string = ';;';
  
    // Default words for fallback
    static readonly _defaultWords: { [key: string]: WordOptions } = {
        ass: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'butt' },
        asses: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.FALSE, separators: Constants.FALSE, sub: 'butts' },
        asshole: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'jerk' },
        badass: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.TRUE, sub: 'cool' },
        bastard: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'idiot' },
        bitch: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'bench' },
        cocksucker: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.TRUE, sub: 'suckup' },
        cunt: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'expletive' },
        dammit: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.FALSE, separators: Constants.TRUE, sub: 'dangit' },
        damn: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.FALSE, separators: Constants.FALSE, sub: 'dang' },
        dumbass: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'idiot' },
        fag: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'gay' },
        faggot: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'gay' },
        fags: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'gays' },
        fuck: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.TRUE, sub: 'freak' },
        goddammit: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.TRUE, sub: 'dangit' },
        hell: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.FALSE, separators: Constants.FALSE, sub: 'heck' },
        jackass: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.TRUE, sub: 'jerk' },
        nigga: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'bruh' },
        nigger: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'man' },
        niggers: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'people' },
        piss: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'pee' },
        pissed: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'ticked' },
        pussies: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'softies' },
        pussy: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'softie' },
        shit: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'crap' },
        slut: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'tramp' },
        tits: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'chest' },
        twat: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'dumbo' },
        twats: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'dumbos' },
        whore: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'tramp' },
        wtf: { lists: [], matchMethod: Constants.MATCH_METHODS.EXACT, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'what' },
        zebi: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        zab: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        zabzoub: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        zabour: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        sorm: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        zouk: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        ja3b: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        khareg: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        nouna: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        kahba: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        gahaba: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        // malhat: duplicate removed
        miboun: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        bassas: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        hawi: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'offensive_term' },
        naik: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'inappropriate_word' },
        nik: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'inappropriate_word' },
        zaaka: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'body_part' },
        khara: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'inappropriate_word' },
        زبي: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        زب: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        زبزوب: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        زبور: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        سرم: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        زوك: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        نونـة: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'private_part' },
        كحبة: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        قهبة: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        malhat: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        مبون: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        بصاص: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        هاوي: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'offensive_term' },
        نيك: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'inappropriate_word' },
        زكّة: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'body_part' },
        خرا: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'inappropriate_word' },
        ديرابك: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'offensive_term' },
        غبي: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' },
        قرود: { lists: [], matchMethod: Constants.MATCH_METHODS.PARTIAL, repeat: Constants.TRUE, separators: Constants.FALSE, sub: 'insult' }
    };

    static readonly _configDefaults = {
      censorCharacter: '*',
      censorFixedLength: 0,
      defaultSubstitution: 'censored',
      defaultWordMatchMethod: Constants.MATCH_METHODS.EXACT,
      defaultWordRepeat: Constants.FALSE,
      defaultWordSeparators: Constants.FALSE,
      filterMethod: Constants.FILTER_METHODS.SUBSTITUTE,
      filterWordList: true,
      iWordAllowlist: [],
      loggingLevel: Constants.LOGGING_LEVELS.WARN,
      preserveCase: true,
      preserveFirst: true,
      preserveLast: false,
      showCounter: true,
      showSummary: true,
      substitutionMark: false,
      wordAllowlist: [],
      wordlistId: 0,
      wordlists: [],
      wordlistsEnabled: true,
      words: undefined,
      wordSubSeparator: ';;',
    };
  
    static initializeDefaults(overrides: any) {
      return Object.assign({}, this._configDefaults, overrides);
    }
    
    // Static so we can access it
    static get _defaults() {
        return this.initializeDefaults(this._configDefaults);
    }

    constructor(data: any = {}) {
        this.words = {};
        Object.assign(this, Config._defaults, data);
    }

    addWord(str: string, options: WordOptions = this.defaultWordOptions()) {
        str = str.trim();
        options = Object.assign({}, this.defaultWordOptions(), options);
    
        if (options.matchMethod !== Constants.MATCH_METHODS.REGEX) {
          str = str.toLowerCase();
        }
    
        if (Object.keys(this.words).includes(str)) {
          return false; // Already exists
        } else {
          options.sub = options.case == Constants.TRUE ? options.sub.trim() : options.sub.trim().toLowerCase();
          this.words[str] = options;
          return true;
        }
    }
  
    defaultWordOptions(): WordOptions {
      return {
        lists: [],
        matchMethod: this.defaultWordMatchMethod,
        repeat: this.defaultWordRepeat,
        separators: this.defaultWordSeparators,
        sub: '',
      };
    }

    sanitizeWords() {
        const sanitizedWords: any = {};
        Object.keys(this.words).sort().forEach((key) => {
            sanitizedWords[key.trim().toLowerCase()] = this.words[key];
        });
        this.words = sanitizedWords;
    }
  }
  
  // =========================================
  // Wordlist Class
  // =========================================
  export class Wordlist {
    all: Word[];
    list: string[];
    regExps: RegExp[];
  
    constructor(cfg: Config, _wordlistId: number) { // Used in original code but not here
      this.all = [];
      this.list = [];
      this.regExps = [];
  
      const words = cfg.words || Config._defaultWords; // Fallback to defaults
      
      const sorted = Object.keys(words).sort((a, b) => b.length - a.length);
  
      sorted.forEach((wordStr) => {
        const options = words[wordStr];
        try {
            const word = new Word(wordStr, options, cfg);
            this.list.push(wordStr);
            this.all.push(word);
            this.regExps.push(word.regExp);
        } catch (err) {
            console.warn(`Failed to add '${wordStr}' to wordlist.`, err);
        }
      });
    }
  
    find(index: number): Word {
        return this.all[index];
    }
  }
  
  // =========================================
  // Filter Class
  // =========================================
  export class Filter {
    cfg: Config;
    wordlist: Wordlist;
    words: any;
  
    constructor(cfg: Config) {
      this.cfg = cfg;
      // Initialize with default words if none provided
      this.words = cfg.words || Config._defaultWords;
      this.cfg.words = this.words;
      
      this.wordlist = new Wordlist(this.cfg, 0);
    }
  
    replaceText(str: string): string {
      let wordlist : Wordlist = this.wordlist;
      let filterMethod = this.cfg.filterMethod === undefined ? Constants.FILTER_METHODS.SUBSTITUTE : this.cfg.filterMethod;
  
      if (filterMethod === Constants.FILTER_METHODS.CENSOR) {
          // --- CENSOR ---
          wordlist.regExps.forEach((regExp, index) => {
              str = str.replace(regExp, (match, ..._args) => {
                  const word = wordlist.find(index);
                  
                  // Handle Unicode matches
                  let processedMatch = match;
                  if (word.unicode || Word.containsDoubleByte(match)) {
                      processedMatch = match.replace(Word.emojiRegExp, this.cfg.censorCharacter);
                  }
  
                  let censoredString = '';
                  const censorLength = this.cfg.censorFixedLength > 0 ? this.cfg.censorFixedLength : processedMatch.length;
                  
                  if (this.cfg.preserveFirst && this.cfg.preserveLast && censorLength > 2) {
                      censoredString = processedMatch[0] + this.cfg.censorCharacter.repeat(censorLength - 2) + processedMatch.slice(-1);
                  } else if (this.cfg.preserveFirst && censorLength > 1) {
                      censoredString = processedMatch[0] + this.cfg.censorCharacter.repeat(censorLength - 1);
                  } else {
                      censoredString = this.cfg.censorCharacter.repeat(censorLength);
                  }
                  
                  return censoredString;
              });
          });
      } else if (filterMethod === Constants.FILTER_METHODS.SUBSTITUTE) {
          // --- SUBSTITUTE ---
          wordlist.regExps.forEach((regExp, index) => {
              str = str.replace(regExp, (match, ..._args) => {
                  const word = wordlist.find(index);
                  let sub = randomArrayElement(word.subs);
  
                  // Case preservation
                  if (this.cfg.preserveCase) {
                      if (Word.allUpperCase(match)) {
                          sub = sub.toUpperCase();
                      } else if (Word.eachWordCapitalized(match)) {
                          sub = Word.capitalizeEachWord(sub);
                      } else if (Word.firstCapitalized(match)) {
                          sub = Word.capitalizeFirst(sub);
                      }
                  }
                  
                  if (this.cfg.substitutionMark) sub = '[' + sub + ']';
                  return sub;
              });
          });
      } else {
          // --- REMOVE or other (Default to simple remove) ---
          wordlist.regExps.forEach((regExp, _index) => {
              str = str.replace(regExp, '');
          });
      }
      
      return str;
    }
  }
