#include <iostream>
#include <vector>
#include <string>
#include <memory>
#include <queue>
#include <algorithm>
#include <sstream>
#include <typeinfo>
using namespace std;
class A { public: int x; A(int x=1):x(x){ cout<<"A("<<x<<") "; } A(const A& o):x(o.x){ cout<<"copyA "; } A(A&& o) noexcept :x(o.x){ o.x=0; cout<<"moveA "; } A& operator=(const A& o){ x=o.x; cout<<"assignA "; return *this; } ~A(){ cout<<"~A("<<x<<") "; } virtual void hi(){ cout<<"A::hi "; } void plain(){ cout<<"A::plain "; } };
class B : public A { A inner; public: B(): A(7), inner(8) { cout<<"B() "; } ~B(){ cout<<"~B "; } void hi() override { cout<<"B::hi "; } void plain(){ cout<<"B::plain "; } };
void byVal(A a){ cout<<"in "; } void byRef(const A& a){ cout<<"ref "; } A make(){ A t(5); return t; }
class Buf { int* d; int n; public: Buf(int n):d(new int[n]),n(n){ for(int i=0;i<n;i++) d[i]=i; } Buf(const Buf& o):d(new int[o.n]),n(o.n){ for(int i=0;i<n;i++) d[i]=o.d[i]; } Buf& operator=(const Buf& o){ if(this!=&o){ delete[] d; n=o.n; d=new int[n]; for(int i=0;i<n;i++) d[i]=o.d[i]; } return *this; } ~Buf(){ delete[] d; } int& operator[](int i){ return d[i]; } int size() const { return n; } };
class Counter { static int c; int id; public: Counter():id(++c){} ~Counter(){ --c; } static int count(){ return c; } int get() const { return id; } }; int Counter::c = 0;
struct P { virtual void f(){ cout<<"P "; } int p=1; }; struct Q : virtual P { int q=2; }; struct R : virtual P { int r=3; }; struct D : Q, R { void f() override { cout<<"D "<<p<<q<<r<<" "; } };
template<class T> T big(T a, T b){ return a>b?a:b; } template<> string big(string a, string b){ return a.size()>b.size()?a:b; }
enum class Color { Red, Green=5, Blue }; enum Day { Mon, Tue };
namespace geo { const double PI=3.14; double area(double r){ return PI*r*r; } }
class Graph { int V; vector<vector<int>> adj; public: Graph(int V):V(V),adj(V){} void add(int a,int b){ adj[a].push_back(b); adj[b].push_back(a);} vector<int> bfs(int s){ vector<int> out; vector<bool> seen(V,false); queue<int> q; q.push(s); seen[s]=true; while(!q.empty()){ int u=q.front(); q.pop(); out.push_back(u); for(int w: adj[u]) if(!seen[w]){ seen[w]=true; q.push(w);} } return out; } };
struct Tree { int v; Tree *l=nullptr,*r=nullptr; Tree(int v):v(v){} }; Tree* ins(Tree* t,int v){ if(!t) return new Tree(v); if(v<t->v) t->l=ins(t->l,v); else t->r=ins(t->r,v); return t; } void in(Tree* t){ if(!t) return; in(t->l); cout<<t->v<<" "; in(t->r); } int h(Tree* t){ return t?1+max(h(t->l),h(t->r)):0; }
class Vec2 { public: double x,y; Vec2(double x,double y):x(x),y(y){} Vec2 operator-() const { return {-x,-y}; } bool operator==(const Vec2& o) const { return x==o.x&&y==o.y; } Vec2& operator+=(const Vec2& o){ x+=o.x;y+=o.y; return *this; } operator bool() const { return x||y; } double operator()(int k){ return k?y:x; } }; ostream& operator<<(ostream& o,const Vec2& v){ return o<<"("<<v.x<<","<<v.y<<")"; } Vec2 operator*(double k,const Vec2& v){ return Vec2(k*v.x,k*v.y); }
class Err : public exception { string m; public: Err(string m):m(m){} const char* what() const noexcept override { return m.c_str(); } }; void thrower(){ A local(99); throw Err("boom"); }
int main(){
  { A a(3); A b=a; b=a; byVal(a); byRef(a); } cout<<endl;
  { B b; A* p=&b; p->hi(); p->plain(); A& r=b; r.hi(); A s=b; s.hi(); } cout<<endl;
  { A m=make(); A n=move(m); cout<<m.x<<n.x<<" "; } cout<<endl;
  { vector<A> v; v.reserve(3); v.push_back(A(1)); v.emplace_back(2); } cout<<endl;
  Buf x(3); Buf y=x; y[0]=9; x=y; cout<<x[0]<<y.size()<<endl;
  { Counter a,b; Counter* c=new Counter; cout<<Counter::count()<<c->get(); delete c; cout<<Counter::count(); } cout<<Counter::count()<<endl;
  D d; P* pp=&d; pp->f(); cout<<d.p<<endl; cout<<big(3,7)<<big(2.5,1.5)<<big<string>("ab","c")<<endl;
  Color c=Color::Blue; cout<<static_cast<int>(c)<<Tue<<(c==Color::Blue)<<geo::area(2)<<endl;
  Graph g(5); g.add(0,1); g.add(0,2); g.add(1,3); g.add(2,4); for(int u: g.bfs(0)) cout<<u; cout<<endl;
  Tree* t=nullptr; for(int v: {5,2,8,1,9,3}) t=ins(t,v); in(t); cout<<h(t)<<endl;
  Vec2 a(1,2); cout<<-a<<(2*a)<<(a==Vec2(1,2))<<a(1); a+=Vec2(1,1); cout<<a; if(a) cout<<"yes"<<endl;
  try { thrower(); } catch(const Err& e){ cout<<e.what()<<endl; } try { try { throw 5; } catch(int i){ cout<<"int"<<i; throw; } } catch(...){ cout<<" again"<<endl; }
  A* base=new B(); if(B* down=dynamic_cast<B*>(base)) down->hi(); delete base; cout<<endl;
  shared_ptr<A> s1=make_shared<A>(4); { shared_ptr<A> s2=s1; weak_ptr<A> w=s1; cout<<s1.use_count()<<w.expired(); } s1.reset(); cout<<(s1?"on":"off")<<endl;
  stringstream ss("10 20 abc"); int i,j; string w; ss>>i>>j>>w; cout<<i+j<<w<<endl; const int N=4; int arr[N]={3,1}; for(int k: arr) cout<<k; int* q=arr; q++; *q=7; cout<<arr[1]<<*(arr+0)<<(q-arr)<<endl;
  int n=5; int& ref=n; ref=6; int copy=ref; copy++; cout<<n<<copy; auto l=[=]() mutable { n++; return n; }; cout<<l()<<l()<<n<<endl; char str[]="hey"; cout<<str<<sizeof(str); str[0]='H'; cout<<str<<endl; unsigned int u=0; u--; cout<<u<<" "<<(size_t)0-1<<endl; cout<<(5>3?"T":"F")<<(char)('a'+2)<<('a'+2)<<true<<1.0/3<<" "<<1e-7<<" "<<100000.0*100<<" "<<1234567.0<<endl;
  do { n--; } while(n>3); cout<<n; for(;;){ if(++n>6) break; if(n==5) continue; cout<<n; } cout<<endl; B arr2[2]; cout<<endl; return 0; }
