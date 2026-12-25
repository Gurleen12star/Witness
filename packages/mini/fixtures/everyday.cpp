#include <bits/stdc++.h>
using namespace std;
struct Node { int val; Node* next; Node(int v): val(v), next(nullptr) {} };
class Shape { public: virtual double area() const = 0; virtual ~Shape(){ cout << "~Shape\n"; } void who(){ cout << "shape\n"; } };
class Circle : public Shape { double r; public: Circle(double r): r(r) { cout << "Circle " << r << endl; } double area() const override { return 3.14159*r*r; } ~Circle(){ cout << "~Circle\n"; } void who(){ cout << "circle\n"; } };
template <typename T> class Stack { vector<T> data; public: void push(const T& x){ data.push_back(x);} T pop(){ T t = data.back(); data.pop_back(); return t; } bool empty() const { return data.empty(); } size_t size() const { return data.size(); } };
int fib(int n){ return n < 2 ? n : fib(n-1) + fib(n-2); }
long long fact(int n){ if(n<=1) return 1; return n * fact(n-1); }
class Money { int p; public: Money(int p=0):p(p){} Money operator+(const Money& o) const { return Money(p+o.p);} bool operator<(const Money&o) const {return p<o.p;} friend ostream& operator<<(ostream& os, const Money& m){ return os << "Rs " << m.p; } Money& operator++(){ ++p; return *this;} Money operator++(int){ Money t=*this; p++; return t;} };
void change(int& a, int b, int* c){ a = 10; b = 20; *c = 30; }
int main(){
  vector<int> v = {5,3,8,1};
  sort(v.begin(), v.end());
  for (int x : v) cout << x << " "; cout << "\n";
  for (auto& x : v) x *= 2;
  cout << accumulate(v.begin(), v.end(), 0) << " " << *max_element(v.begin(), v.end()) << endl;
  map<string,int> m; m["b"]=2; m["a"]++; m["a"]+=5;
  for (auto& [k, val] : m) cout << k << "=" << val << ",";
  for (auto it = m.begin(); it != m.end(); ++it) cout << it->first << it->second << ";"; cout << endl;
  unordered_map<char,int> cnt; string s = "hello"; for(char c: s) cnt[c]++; cout << cnt['l'] << cnt.count('z') << "\n";
  Node* head = new Node(1); head->next = new Node(2); head->next->next = new Node(3);
  Node* prev = nullptr; while(head){ Node* n = head->next; head->next = prev; prev = head; head = n; }
  for(Node* p=prev;p;p=p->next) cout << p->val << "->"; cout << "null\n";
  { Shape* sh = new Circle(2.0); cout << fixed << setprecision(2) << sh->area() << endl; sh->who(); delete sh; }
  Stack<string> st; st.push("a"); st.push("b"); cout << st.pop() << st.size() << "\n";
  cout << fib(15) << " " << fact(15) << " " << 7/2 << " " << 7/2.0 << " " << -7%3 << "\n";
  int a=1,b=2,c=3; change(a,b,&c); cout << a << b << c << "\n";
  Money x(5), y(7); cout << x+y << " " << (x<y) << " " << ++x << " " << x++ << " " << x << "\n";
  priority_queue<int, vector<int>, greater<int>> pq; for(int i: {4,1,3}) pq.push(i); while(!pq.empty()){ cout << pq.top(); pq.pop(); } cout << "\n";
  auto add = [&](int k) { a += k; return a; }; cout << add(5) << a << "\n";
  function<int(int)> f = [&](int n) { return n<=1?1:n*f(n-1); }; cout << f(5) << "\n";
  try { throw runtime_error("bad"); } catch (const exception& e) { cout << "caught " << e.what() << "\n"; }
  try { vector<int> z(2); z.at(5); } catch (out_of_range& e) { cout << e.what() << "\n"; }
  int arr[2][3] = {{1,2,3},{4,5,6}}; int sum=0; for(int i=0;i<2;i++) for(int j=0;j<3;j++) sum+=arr[i][j]; cout << sum << sizeof(arr)/sizeof(arr[0]) << "\n";
  pair<int,string> p = {1,"x"}; cout << p.first << p.second << "\n";
  vector<pair<int,int>> ps = {{3,1},{1,2},{3,0}}; sort(ps.begin(),ps.end(),[](const pair<int,int>&a,const pair<int,int>&b){return a.first>b.first || (a.first==b.first && a.second<b.second);}); for(auto&q:ps) cout<<q.first<<q.second<<" "; cout<<"\n";
  unique_ptr<Circle> u = make_unique<Circle>(1.0); shared_ptr<Circle> s1 = make_shared<Circle>(3.0); { auto s2 = s1; cout << s1.use_count() << "\n"; } cout << s1.use_count() << "\n";
  long long big = 1e18; big += 5; cout << big << " " << big % 1000000007 << "\n"; printf("%5d|%-5s|%05.1f|%c\n", 42, "ab", 3.14159, 'z');
  string t = "abc"; reverse(t.begin(), t.end()); t += 'd'; t = t + "e"; cout << t << t.substr(1,2) << t.find("d") << (t.find("q")==string::npos) << "\n";
  set<int> S = {3,1,2,3}; cout << S.size() << *S.begin() << *S.rbegin() << (S.lower_bound(2)!=S.end()) << "\n";
  switch(a){ case 15: cout << "fifteen\n"; case 1: cout << "fall\n"; break; default: cout << "no"; }
  int* dyn = new int[3]{1,2,3}; int* q = dyn; cout << *(q+1) << q[2] << "\n"; delete[] dyn;
}
