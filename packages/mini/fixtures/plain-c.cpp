#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define MAX 5
#define SQ(x) ((x)*(x))
typedef struct { int id; char name[20]; float cgpa; } Student;
typedef struct Node { int data; struct Node* next; } Node;
int q[MAX], front=-1, rear=-1;
void enqueue(int x){ if((rear+1)%MAX==front){ printf("full\n"); return; } if(front==-1) front=0; rear=(rear+1)%MAX; q[rear]=x; }
int dequeue(){ if(front==-1) return -1; int x=q[front]; if(front==rear) front=rear=-1; else front=(front+1)%MAX; return x; }
void swap(int* a,int* b){ int t=*a; *a=*b; *b=t; }
void bubble(int a[], int n){ for(int i=0;i<n-1;i++) for(int j=0;j<n-1-i;j++) if(a[j]>a[j+1]) swap(&a[j],&a[j+1]); }
Node* push(Node* h,int d){ Node* n=(Node*)malloc(sizeof(Node)); n->data=d; n->next=h; return n; }
int cmp(const void* a,const void* b){ return *(int*)a-*(int*)b; }
int main(){ for(int i=1;i<=6;i++) enqueue(i*10); int one=dequeue(); int two=dequeue(); printf("%d %d\n", one, two); enqueue(60); for(int i=front;;i=(i+1)%MAX){ printf("%d ",q[i]); if(i==rear) break; } printf("\n");
 int a[]={5,1,4,2,8}; int n=sizeof(a)/sizeof(a[0]); bubble(a,n); for(int i=0;i<n;i++) printf("%d ",a[i]); printf("%d\n",SQ(3+1));
 Student s; s.id=7; strcpy(s.name,"Asha"); s.cgpa=8.756f; printf("%d %s %.2f %lu\n",s.id,s.name,s.cgpa,strlen(s.name)); Node* h=NULL; for(int i=0;i<3;i++) h=push(h,i); for(Node* p=h;p!=NULL;p=p->next) printf("%d->",p->data); printf("NULL\n");
 int m[2][2]={{1,2},{3,4}}; int (*f)(int,int); printf("%d %x %o %c %5.1f%%\n",m[1][1],255,8,65,99.5); int x=10; int* p=&x; int** pp=&p; **pp=20; printf("%d %d\n",x,*p); return 0; }
